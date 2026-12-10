import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local', quiet: true })

import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { sql } from 'drizzle-orm'
import * as schema from '../lib/db/schema'
import { apiFetch, str, MAX_CONSECUTIVE_FAILURES, type Db } from './syncShared'

const OVERDUE_DAYS = 14

interface Component {
  ComponentType?: string
  ComponentText?: string
}

interface HansardDivision {
  ayes: number
  noes: number
  chair: string | null
}

interface DivisionRow {
  document_id: string
  day: string
  total_ayes: number
  total_noes: number
  unchecked: boolean
  overdue: boolean
}

interface DeputyRow {
  person_id: string
  full_name: string
  role: string
  start_date: string
  end_date: string | null
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function parseDivisions(components: Component[]): HansardDivision[] {
  const found: HansardDivision[] = []
  let chair: string | null = null
  let namedSpeaker: string | null = null
  for (const c of components) {
    const text = str(c.ComponentText)
    if (c.ComponentType === 'Procedure Line' && /in the Chair/i.test(text)) {
      const isSpeaker = !/(Deputy|Acting|Temporary) Speaker/i.test(text)
      const hasName = /\[[^\]]+\]/.test(text)
      if (isSpeaker && hasName) namedSpeaker = text
      chair = isSpeaker && !hasName && namedSpeaker ? namedSpeaker : text
    } else if (c.ComponentType === 'Division') {
      const totals = text.replace(/<[^>]+>/g, ' ').match(/Ayes\s*:?\s*(\d+)\s*[;,]?\s*Noes\s*:?\s*(\d+)/i)
      if (totals) found.push({ ayes: Number(totals[1]), noes: Number(totals[2]), chair })
    }
  }
  return found
}

// undefined means the Deputy Speaker could not be identified.
function resolveDeputy(chair: string, day: string, deputies: DeputyRow[]): string | null | undefined {
  if (!/Deputy Speaker/i.test(chair)) return null
  const serving = deputies.filter((d) => d.start_date <= day && (!d.end_date || d.end_date >= day))
  const named = chair.match(/\[([^\]]+)\]/)?.[1]
  const surname = named ? plain(named.replace(/^(Mr|Mrs|Ms|Miss|Dr)\s+/i, '')) : null
  const matches = surname
    ? serving.filter((d) => ` ${plain(d.full_name)} `.includes(` ${surname} `))
    : /Principal/i.test(chair)
      ? serving.filter((d) => d.role === 'Principal Deputy Speaker')
      : []
  const ids = new Set(matches.map((d) => d.person_id))
  return ids.size === 1 ? [...ids][0] : undefined
}

interface TermRow {
  person_id: string
  full_name: string
  mandate_start: string | null
  mandate_end: string | null
}

function chairRole(chair: string): string {
  if (/Principal Deputy Speaker/i.test(chair)) return 'Principal Deputy Speaker'
  if (/Deputy Speaker/i.test(chair)) return 'Deputy Speaker'
  if (/Acting Speaker/i.test(chair)) return 'Acting Speaker'
  if (/Temporary Speaker/i.test(chair)) return 'Temporary Speaker'
  return 'Speaker'
}

function servingMember(named: string, day: string, terms: TermRow[]): TermRow | null {
  const surname = plain(named.replace(/^(Mr|Mrs|Ms|Miss|Dr)\s+/i, ''))
  const matches = terms
    .filter((t) => (!t.mandate_start || t.mandate_start <= day) && (!t.mandate_end || t.mandate_end >= day))
    .filter((t) => ` ${plain(t.full_name)} `.includes(` ${surname} `))
  return new Set(matches.map((t) => t.person_id)).size === 1 ? matches[0] : null
}

// undefined means the Acting or Temporary Speaker could not be identified.
function resolveActing(chair: string, day: string, terms: TermRow[]): string | null | undefined {
  if (!/(Acting|Temporary) Speaker/i.test(chair)) return null
  const named = chair.match(/\[([^\]]+)\]/)?.[1]
  return (named && servingMember(named, day, terms)?.person_id) || undefined
}

// Falls back to the name as Hansard prints it.
function chairName(chair: string, day: string, terms: TermRow[], speakers: DeputyRow[]): string | null {
  const named = chair.match(/\[([^\]]+)\]/)?.[1]
  if (named) return servingMember(named, day, terms)?.full_name ?? named
  if (chairRole(chair) !== 'Speaker') return null
  return speakers.find((s) => s.start_date <= day && (!s.end_date || s.end_date >= day))?.full_name ?? null
}

export async function syncDivisionChairs(db: Db, all = false, dryRun = false): Promise<string | undefined> {
  console.log(`[syncDivisionChairs] Starting${all ? ' (all divisions)' : ''}${dryRun ? ' (dry run)' : ''}...`)

  const [divisionResult, reportResult, roleResult, castResult, termResult] = await Promise.all([
    db.execute(sql`
      SELECT document_id, (division_date AT TIME ZONE 'Europe/London')::date::text AS day,
        total_ayes, total_noes, (chair_checked_at IS NULL OR chair_name IS NULL) AS unchecked,
        division_date < NOW() - ${`${OVERDUE_DAYS} days`}::interval AS overdue
      FROM divisions
      ORDER BY division_date
    `),
    db.execute(sql`SELECT report_doc_id, plenary_date::text AS day FROM hansard_reports`),
    db.execute(sql`
      SELECT h.person_id, p.full_name, h.role, h.start_date::text AS start_date, h.end_date::text AS end_date
      FROM member_role_history h
      JOIN people p ON p.person_id = h.person_id
      WHERE h.role IN ('Speaker', 'Deputy Speaker', 'Principal Deputy Speaker')
    `),
    db.execute(sql`
      SELECT document_id, person_id FROM votes
      WHERE vote <> 'NO_SHOW'
    `),
    db.execute(sql`
      SELECT t.person_id, p.full_name, t.mandate_start::text AS mandate_start, t.mandate_end::text AS mandate_end
      FROM member_terms t
      JOIN people p ON p.person_id = t.person_id
    `),
  ])

  const divisions = divisionResult.rows as unknown as DivisionRow[]
  const reports = reportResult.rows as { report_doc_id: string; day: string }[]
  const roles = roleResult.rows as unknown as DeputyRow[]
  const deputies = roles.filter((r) => r.role !== 'Speaker')
  const speakers = roles.filter((r) => r.role === 'Speaker')
  const terms = termResult.rows as unknown as TermRow[]
  const castVotes = new Set((castResult.rows as { document_id: string; person_id: string }[]).map((v) => `${v.document_id}|${v.person_id}`))

  const pendingIds = new Set(divisions.filter((d) => all || d.unchecked).map((d) => d.document_id))
  const days = [...new Set(divisions.filter((d) => pendingIds.has(d.document_id)).map((d) => d.day))]
  console.log(`[syncDivisionChairs] Divisions to check: ${pendingIds.size} across ${days.length} sitting day(s)`)

  const chaired = new Map<string, number>()
  let checked = 0
  let overdue = 0
  let failedDays = 0
  let consecutiveFailures = 0

  for (const day of days) {
    const hansard: HansardDivision[] = []
    let failed = false

    for (const report of reports.filter((r) => r.day === day)) {
      const data = await apiFetch<{ AllHansardComponentsList?: { HansardComponent?: Component | Component[] } }>(
        `/hansard.asmx/GetHansardComponentsByReportId_JSON?reportId=${report.report_doc_id}`
      )
      await sleep(100)
      if (!data) {
        failed = true
        break
      }
      const raw = data.AllHansardComponentsList?.HansardComponent ?? []
      hansard.push(...parseDivisions(Array.isArray(raw) ? raw : [raw]))
    }

    if (failed) {
      failedDays++
      consecutiveFailures++
      console.error(`[syncDivisionChairs] Could not fetch Hansard for ${day}, will retry next run`)
      if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
        throw new Error(`[syncDivisionChairs] Stopped after ${consecutiveFailures} failures in a row, the API looks unavailable (checked divisions were saved first)`)
      }
      continue
    }
    consecutiveFailures = 0

    const dayDivisions = divisions.filter((d) => d.day === day)
    for (const d of dayDivisions) {
      if (!pendingIds.has(d.document_id)) continue

      // Identical totals on one day pair up in order.
      const sameTotals = dayDivisions.filter((x) => x.total_ayes === d.total_ayes && x.total_noes === d.total_noes)
      const candidates = hansard.filter((h) => h.ayes === d.total_ayes && h.noes === d.total_noes)
      const match = candidates.length === sameTotals.length ? candidates[sameTotals.indexOf(d)] : undefined

      let problem: string | null = null
      let personId: string | null = null
      let name: string | null = null
      let role: string | null = null
      if (!match) {
        problem = 'no matching Hansard division yet'
      } else if (!match.chair) {
        problem = 'Hansard does not show who was in the chair'
      } else {
        const deputy = resolveDeputy(match.chair, day, deputies)
        const resolved = deputy === null ? resolveActing(match.chair, day, terms) : deputy
        if (resolved === undefined) problem = `could not identify "${match.chair}"`
        else if (resolved && castVotes.has(`${d.document_id}|${resolved}`)) problem = `person ${resolved} is recorded as both chairing and voting`
        else {
          personId = resolved
          role = chairRole(match.chair)
          name = deputy
            ? deputies.find((x) => x.person_id === deputy)?.full_name ?? null
            : chairName(match.chair, day, terms, speakers)
          if (!name) problem = `could not name "${match.chair}"`
        }
      }

      if (problem) {
        if (d.overdue) overdue++
        console.warn(`[syncDivisionChairs] Division ${d.document_id} (${day}): ${problem}`)
        continue
      }

      checked++
      const label = `${name}, ${role}`
      chaired.set(label, (chaired.get(label) ?? 0) + 1)
      if (dryRun) continue
      await db.execute(sql`
        UPDATE divisions
        SET chair_person_id = ${personId}, chair_name = ${name}, chair_role = ${role}, chair_checked_at = NOW()
        WHERE document_id = ${d.document_id}
      `)
    }
  }

  for (const [label, count] of chaired) console.log(`[syncDivisionChairs] ${label}: ${count}`)
  console.log(`[syncDivisionChairs] Checked: ${checked}, left for next run: ${pendingIds.size - checked}`)
  if (dryRun) console.log('[syncDivisionChairs] Dry run, no changes made.')
  if (failedDays > 0 && failedDays === days.length) {
    throw new Error(`[syncDivisionChairs] Every Hansard request failed (${failedDays}), possible API failure`)
  }
  return overdue > 0 ? `${overdue} division(s) over ${OVERDUE_DAYS} days old still have no chair recorded` : undefined
}

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set in .env.local')
  const db = drizzle(neon(url), { schema })
  const note = await syncDivisionChairs(db, process.argv.includes('--all'), process.argv.includes('--dry-run'))
  if (note) console.warn(`[syncDivisionChairs] ${note}`)
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Division chairs sync failed:', err)
    process.exit(1)
  })
}
