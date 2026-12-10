import { sql, eq, and, desc, notInArray } from 'drizzle-orm'
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http'
import * as schema from './schema'
import { people, memberTerms, memberRoleHistory, memberFormerParties } from './schema'
import { mandateForToday } from '../constants/mandates'

const dayOffset = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86400000).toISOString().slice(0, 10)

type Db = NeonHttpDatabase<typeof schema>

export type MemberSnapshot = {
  personId: string
  fullName: string
  imgUrl: string | null
  party: string | null
  constituency: string | null
  isCurrent: boolean
  /** Only pass when a source actually provides it; omit to leave any existing email untouched. */
  email?: string | null
}

// Records the party a member has left, ending yesterday. Call before upsertMemberSnapshot.
export async function recordFormerParty(db: Db, personId: string, party: string): Promise<void> {
  const mandate = mandateForToday()
  const [term] = await db
    .select({ start: memberTerms.mandateStart })
    .from(memberTerms)
    .where(and(eq(memberTerms.personId, personId), eq(memberTerms.mandate, mandate.id)))
  const [last] = await db
    .select({ endDate: memberFormerParties.endDate })
    .from(memberFormerParties)
    .where(eq(memberFormerParties.personId, personId))
    .orderBy(desc(memberFormerParties.endDate))
    .limit(1)

  const termStart = term?.start ?? mandate.start
  const afterLast = last ? dayOffset(last.endDate, 1) : termStart
  const startDate = afterLast > termStart ? afterLast : termStart
  const endDate = dayOffset(new Date().toISOString().slice(0, 10), -1)
  if (endDate < startDate) return

  await db.insert(memberFormerParties).values({ personId, party, startDate, endDate }).onConflictDoNothing()
}

// Upserts identity into `people` and the per-mandate snapshot into `member_terms`.
export async function upsertMemberSnapshot(db: Db, m: MemberSnapshot): Promise<void> {
  // Never overwrite a downloaded image with an API URL or clobber an existing email.
  await db
    .insert(people)
    .values({
      personId: m.personId,
      fullName: m.fullName,
      imgUrl: m.imgUrl,
      email: m.email ?? null,
    })
    .onConflictDoUpdate({
      target: people.personId,
      set: {
        fullName: m.fullName,
        imgUrl: sql`CASE WHEN ${people.imgUrl} LIKE '/mla-images/%' THEN ${people.imgUrl} ELSE ${m.imgUrl} END`,
        ...(m.email !== undefined ? { email: m.email } : {}),
      },
    })

  // Per-mandate snapshot for the current term.11
  await db
    .insert(memberTerms)
    .values({
      personId: m.personId,
      mandate: mandateForToday().id,
      party: m.party,
      constituency: m.constituency,
      isCurrent: m.isCurrent,
    })
    .onConflictDoUpdate({
      target: [memberTerms.personId, memberTerms.mandate],
      set: {
        party: m.party,
        constituency: m.constituency,
        isCurrent: m.isCurrent,
        updatedAt: new Date(),
      },
    })
}

// Updates mandate window + assembly role on the current-mandate member_terms row.
export async function updateMemberTermRoles(
  db: Db,
  personId: string,
  r: {
    mandateStart?: string | null
    mandateEnd: string | null
    assemblyRole: string | null
    assemblyRoleStart: string | null
    assemblyRoleEnd: string | null
    /** Pass to set designation (including null to clear); omit to leave it untouched. */
    designation?: string | null
  },
): Promise<void> {
  await db
    .update(memberTerms)
    .set({
      ...(r.mandateStart ? { mandateStart: r.mandateStart } : {}),
      mandateEnd: r.mandateEnd ?? null,
      assemblyRole: r.assemblyRole,
      assemblyRoleStart: r.assemblyRoleStart ?? null,
      assemblyRoleEnd: r.assemblyRoleEnd ?? null,
      ...(r.designation !== undefined ? { designation: r.designation } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(memberTerms.personId, personId), eq(memberTerms.mandate, mandateForToday().id)))
}

export type MemberRoleRow = {
  affiliationId: string
  roleType: string
  role: string
  organisation: string | null
  organisationId: string | null
  startDate: string
  endDate: string | null
  mandate: string
}

// Makes a member's salary-relevant role history for a mandate match the source exactly: every field is
// refreshed (not only the end date), and rows the source no longer returns are removed. Nothing is
// pruned when the source returned no usable roles, so a failed or empty fetch can never wipe a member.
export async function syncMemberRoleHistory(db: Db, personId: string, mandateId: string, rows: MemberRoleRow[]): Promise<void> {
  for (const r of rows) {
    await db
      .insert(memberRoleHistory)
      .values({ personId, ...r })
      .onConflictDoUpdate({
        target: memberRoleHistory.affiliationId,
        set: {
          roleType: r.roleType,
          role: r.role,
          organisation: r.organisation,
          organisationId: r.organisationId,
          startDate: r.startDate,
          endDate: r.endDate,
          mandate: r.mandate,
          updatedAt: new Date(),
        },
      })
  }
  if (rows.length === 0) return
  await db
    .delete(memberRoleHistory)
    .where(and(
      eq(memberRoleHistory.personId, personId),
      eq(memberRoleHistory.mandate, mandateId),
      notInArray(memberRoleHistory.affiliationId, rows.map((r) => r.affiliationId)),
    ))
}
