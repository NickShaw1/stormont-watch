import { sql } from 'drizzle-orm'
import { CURRENT_MANDATE as CURRENT_MANDATE_CONFIG, mandateById } from '@/lib/constants/mandates'

export const mlaImg = (personId: string | null | undefined): string | null =>
  personId ? `/mla-images/${personId}.jpg` : null

export const effectiveStageDate = (alias: string) =>
  sql.raw(`COALESCE((${alias}.decision_date + time '12:00') AT TIME ZONE 'UTC', ${alias}.plenary_date)`)

export const stageWasHeld = (alias: string) =>
  sql.raw(`NOT (${alias}.hansard_report_complete IS TRUE AND ${alias}.hansard_debated IS FALSE AND ${alias}.decision_outcome IS NULL AND ${alias}.division_id IS NULL)`)

export const CURRENT_MANDATE = CURRENT_MANDATE_CONFIG.id
/** First day of the current mandate, e.g. '2022-05-05'. */
export const CURRENT_MANDATE_START = CURRENT_MANDATE_CONFIG.start

// Month-range bounds for a mandate's trend charts: its own start to end/NOW().
export function trendBounds(mandate: string) {
  const meta = mandateById(mandate)
  const start = meta?.start ?? CURRENT_MANDATE_START
  return {
    startSql: sql`${start}::timestamptz`,
    endSql: meta?.end ? sql`${meta.end}::timestamptz` : sql`NOW()`,
  }
}

// First day of the given mandate as an ISO date string.
export function mandateStartOf(mandate: string): string {
  return mandateById(mandate)?.start ?? CURRENT_MANDATE_START
}

// Excludes the Speaker and whoever is in the chair (Standing Order 26(2)).
export function eligibleToVote(personIdSql: ReturnType<typeof sql>, divisionDateSql: ReturnType<typeof sql>, chairPersonIdSql: ReturnType<typeof sql>) {
  return sql`(${chairPersonIdSql} IS DISTINCT FROM ${personIdSql} AND NOT EXISTS (
    SELECT 1 FROM member_role_history mrh
    WHERE mrh.person_id = ${personIdSql}
    AND mrh.role = 'Speaker'
    AND ${divisionDateSql}::date >= mrh.start_date
    AND (mrh.end_date IS NULL OR ${divisionDateSql}::date < mrh.end_date)
  ))`
}

// The party a member belonged to on a date, else their current one.
export function partyOn(personIdSql: ReturnType<typeof sql>, dateSql: ReturnType<typeof sql>, currentPartySql: ReturnType<typeof sql>) {
  return sql`COALESCE((
    SELECT fp.party FROM member_former_parties fp
    WHERE fp.person_id = ${personIdSql}
    AND ${dateSql}::date BETWEEN fp.start_date AND fp.end_date
    LIMIT 1
  ), ${currentPartySql})`
}

export function isCurrentSpeaker(personIdSql: ReturnType<typeof sql>) {
  return sql`EXISTS (
    SELECT 1 FROM member_role_history mrh
    WHERE mrh.person_id = ${personIdSql}
    AND mrh.role = 'Speaker'
    AND mrh.end_date IS NULL
  )`
}
