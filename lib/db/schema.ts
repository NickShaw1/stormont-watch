import { sql } from 'drizzle-orm'
import { pgTable, pgView, text, integer, timestamp, date, serial, unique, boolean, numeric, primaryKey, smallint, index, foreignKey, check } from 'drizzle-orm/pg-core'

// View over people + member_terms, covering every mandate. Filter by mandate.
export const members = pgView('members', {
  personId: text('person_id').notNull(),
  fullName: text('full_name').notNull(),
  party: text('party'),
  constituency: text('constituency'),
  imgUrl: text('img_url'),
  isCurrent: boolean('is_current').notNull(),
  mandateStart: date('mandate_start'),
  mandateEnd: date('mandate_end'),
  assemblyRole: text('assembly_role'),
  assemblyRoleStart: date('assembly_role_start'),
  assemblyRoleEnd: date('assembly_role_end'),
  email: text('email'),
  mandate: text('mandate').notNull(),
  confirmedSilent: boolean('confirmed_silent').notNull(),
  designation: text('designation'),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
}).existing()

export const mandates = pgTable('mandates', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  electionDate: date('election_date'),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
  isCurrent: boolean('is_current').notNull().default(false),
})

export const people = pgTable('people', {
  personId: text('person_id').primaryKey(),
  fullName: text('full_name').notNull(),
  imgUrl: text('img_url'),
  email: text('email'),
})

export const memberTerms = pgTable('member_terms', {
  personId: text('person_id').notNull(),
  mandate: text('mandate').notNull(),
  party: text('party'),
  constituency: text('constituency'),
  designation: text('designation'),
  isCurrent: boolean('is_current').notNull().default(false),
  mandateStart: date('mandate_start'),
  mandateEnd: date('mandate_end'),
  assemblyRole: text('assembly_role'),
  assemblyRoleStart: date('assembly_role_start'),
  assemblyRoleEnd: date('assembly_role_end'),
  confirmedSilent: boolean('confirmed_silent').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'member_terms_pkey', columns: [t.personId, t.mandate] }),
  foreignKey({ name: 'member_terms_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
  foreignKey({ name: 'member_terms_mandate_fkey', columns: [t.mandate], foreignColumns: [mandates.id] }),
])

export const memberFormerParties = pgTable('member_former_parties', {
  personId: text('person_id').notNull(),
  party: text('party').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
}, (t) => [
  primaryKey({ name: 'member_former_parties_pkey', columns: [t.personId, t.startDate] }),
  foreignKey({ name: 'member_former_parties_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
  check('member_former_parties_check', sql`${t.endDate} >= ${t.startDate}`),
])

export type Mandate = typeof mandates.$inferSelect
export type Person = typeof people.$inferSelect

export const divisions = pgTable('divisions', {
  documentId: text('document_id').primaryKey(),
  eventId: text('event_id'),
  subject: text('subject').notNull(),
  divisionDate: timestamp('division_date', { withTimezone: true }).notNull(),
  divisionType: text('division_type'),
  outcome: text('outcome'),
  totalAyes: integer('total_ayes'),
  totalNoes: integer('total_noes'),
  totalAbstains: integer('total_abstains'),
  nationalistAyes: integer('nationalist_ayes'),
  unionistAyes: integer('unionist_ayes'),
  otherAyes: integer('other_ayes'),
  nationalistNoes: integer('nationalist_noes'),
  unionistNoes: integer('unionist_noes'),
  otherNoes: integer('other_noes'),
  motionText: text('motion_text'),
  title: text('title'),
  tabledBy: text('tabled_by'),
  tabledByRole: text('tabled_by_role'),
  motionCategory: text('motion_category'),
  isMotionAmendment: boolean('is_motion_amendment').notNull().default(false),
  parentMotionText: text('parent_motion_text'),
  mandate: text('mandate').notNull(),
  petitionDocumentId: text('petition_document_id'),
  petitionTabledDate: date('petition_tabled_date'),
  petitionPlenaryDate: date('petition_plenary_date'),
  petitionSignatories: integer('petition_signatories'),
  petitionCheckedAt: timestamp('petition_checked_at', { withTimezone: true }),
  chairPersonId: text('chair_person_id'),
  chairCheckedAt: timestamp('chair_checked_at', { withTimezone: true }),
  chairName: text('chair_name'),
  chairRole: text('chair_role'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  foreignKey({ name: 'divisions_chair_person_id_fkey', columns: [t.chairPersonId], foreignColumns: [people.personId] }),
  index('idx_divisions_date').on(t.divisionDate.desc().nullsFirst()),
])

export const votes = pgTable('votes', {
  id: serial('id').primaryKey(),
  documentId: text('document_id').notNull(),
  personId: text('person_id').notNull(),
  vote: text('vote').notNull(),
  designation: text('designation'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  unique('votes_document_id_person_id_key').on(t.documentId, t.personId),
  foreignKey({ name: 'votes_document_id_fkey', columns: [t.documentId], foreignColumns: [divisions.documentId] }),
  foreignKey({ name: 'votes_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
  index('idx_votes_document_id').on(t.documentId),
  index('idx_votes_person_id').on(t.personId),
])

export const hansardReports = pgTable('hansard_reports', {
  reportDocId: text('report_doc_id').primaryKey(),
  plenaryDate: date('plenary_date').notNull(),
  sessionName: text('session_name'),
  fullyProcessed: boolean('fully_processed').notNull().default(false),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  index('idx_hansard_plenary_date').on(t.plenaryDate),
])

export const hansardContributions = pgTable('hansard_contributions', {
  id: serial('id').primaryKey(),
  personId: text('person_id').notNull(),
  reportDocId: text('report_doc_id').notNull(),
  plenaryDate: date('plenary_date').notNull(),
  debateTitle: text('debate_title').notNull(),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique('hansard_contributions_person_id_report_doc_id_debate_title_key').on(t.personId, t.reportDocId, t.debateTitle),
  foreignKey({ name: 'hansard_contributions_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
])

// Past-mandate rows are kept; sync prunes only the current mandate.
export const ministers = pgTable('ministers', {
  personId: text('person_id').notNull(),
  department: text('department').notNull(),
  roleTitle: text('role_title'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'ministers_pkey', columns: [t.personId, t.mandate] }),
  foreignKey({ name: 'ministers_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
])

export const committeeChairs = pgTable('committee_chairs', {
  personId: text('person_id').notNull(),
  committeeName: text('committee_name').notNull(),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'committee_chairs_pkey', columns: [t.personId, t.mandate] }),
  foreignKey({ name: 'committee_chairs_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
])

export const expenses = pgTable('expenses', {
  personId: text('person_id').notNull(),
  financialYear: text('financial_year').notNull(),
  period: text('period').notNull(),
  constituencyOffice: numeric('constituency_office', { precision: 10, scale: 2 }).default('0'),
  otherExpenses: numeric('other_expenses', { precision: 10, scale: 2 }).default('0'),
  allowances: numeric('allowances', { precision: 10, scale: 2 }).default('0'),
  staffCosts: numeric('staff_costs', { precision: 10, scale: 2 }).default('0'),
  total: numeric('total', { precision: 10, scale: 2 }).default('0'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'expenses_pkey', columns: [t.personId, t.financialYear] }),
  foreignKey({ name: 'expenses_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
])

// Assembly-wide expense line items from the same published figures that aren't
// attributable to an individual MLA (e.g. "Disability & Security Measures Costs").
export const institutionalExpenses = pgTable('institutional_expenses', {
  financialYear: text('financial_year').notNull(),
  category: text('category').notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull().default('0'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'institutional_expenses_pkey', columns: [t.financialYear, t.category] }),
])

export const bills = pgTable('bills', {
  billId: text('bill_id').primaryKey(),
  shortTitle: text('short_title').notNull(),
  longTitle: text('long_title'),
  billType: text('bill_type'),
  isAccelerated: boolean('is_accelerated').default(false),
  currentStage: text('current_stage'),
  latestDate: timestamp('latest_date', { withTimezone: true }),
  royalAssentDate: date('royal_assent_date'),
  actTitle: text('act_title'),
  legislationUrl: text('legislation_url'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  index('bills_latest_date_idx').on(t.latestDate.desc().nullsFirst()),
])

export const billStages = pgTable('bill_stages', {
  documentId: text('document_id').primaryKey(),
  billId: text('bill_id'),
  stage: text('stage').notNull(),
  plenaryDate: timestamp('plenary_date', { withTimezone: true }).notNull(),
  hasDivision: boolean('has_division').default(false),
  divisionId: text('division_id'),
  mandate: text('mandate').notNull(),
  itemTitle: text('item_title'),
  eventType: text('event_type').notNull().default('stage'),
  rawTitle: text('raw_title'),
  itemText: text('item_text'),
  decisionMethod: text('decision_method'),
  decisionOutcome: text('decision_outcome'),
  decisionDate: date('decision_date'),
  decisionCheckedAt: timestamp('decision_checked_at', { withTimezone: true }),
  hansardCheckedAt: timestamp('hansard_checked_at', { withTimezone: true }),
  hansardReportComplete: boolean('hansard_report_complete'),
  hansardDebated: boolean('hansard_debated'),
  hansardOutcome: text('hansard_outcome'),
  hansardPetitionDate: date('hansard_petition_date'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  foreignKey({ name: 'bill_stages_bill_id_fkey', columns: [t.billId], foreignColumns: [bills.billId] }),
  foreignKey({ name: 'bill_stages_division_id_fkey', columns: [t.divisionId], foreignColumns: [divisions.documentId] }),
  index('bill_stages_bill_id_idx').on(t.billId),
  index('bill_stages_bill_id_plenary_date_idx').on(t.billId, t.plenaryDate),
  index('bill_stages_decision_date_idx').on(t.decisionDate),
  index('bill_stages_plenary_date_idx').on(t.plenaryDate.desc().nullsFirst()),
])

export const billItemTablers = pgTable('bill_item_tablers', {
  documentId: text('document_id').notNull(),
  tablerOrder: integer('tabler_order').notNull(),
  personId: text('person_id'),
  tablerName: text('tabler_name').notNull(),
  tablerTitle: text('tabler_title'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'bill_item_tablers_pkey', columns: [t.documentId, t.tablerOrder] }),
  foreignKey({ name: 'bill_item_tablers_document_id_fkey', columns: [t.documentId], foreignColumns: [billStages.documentId] }).onDelete('cascade'),
  index('bill_item_tablers_person_id_idx').on(t.personId),
])

export const billCommitteeItems = pgTable('bill_committee_items', {
  eventId: text('event_id').notNull(),
  itemId: text('item_id').notNull(),
  itemOrder: integer('item_order').notNull(),
  billId: text('bill_id'),
  billTitle: text('bill_title').notNull(),
  committeeName: text('committee_name').notNull(),
  meetingDate: date('meeting_date').notNull(),
  itemType: text('item_type').notNull(),
  itemTitle: text('item_title').notNull(),
  session: text('session'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  primaryKey({ name: 'bill_committee_items_pkey', columns: [t.eventId, t.itemId, t.itemOrder] }),
  foreignKey({ name: 'bill_committee_items_bill_id_fkey', columns: [t.billId], foreignColumns: [bills.billId] }),
  index('bill_committee_items_bill_id_meeting_date_idx').on(t.billId, t.meetingDate),
])

export type Member = typeof members.$inferSelect
export type Division = typeof divisions.$inferSelect
export type Vote = typeof votes.$inferSelect
export type Minister = typeof ministers.$inferSelect
export type CommitteeChair = typeof committeeChairs.$inferSelect
export type Bill = typeof bills.$inferSelect

export const registeredInterests = pgTable('registered_interests', {
  id: serial('id').primaryKey(),
  personId: text('person_id').notNull(),
  registerCategoryId: text('register_category_id').notNull(),
  registerCategory: text('register_category').notNull(),
  registerEntry: text('register_entry').notNull(),
  registerEntryStartDate: timestamp('register_entry_start_date', { withTimezone: true }),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  unique('registered_interests_person_cat_entry_mandate_key').on(t.personId, t.registerCategoryId, t.registerEntry, t.mandate),
  foreignKey({ name: 'registered_interests_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
  index('idx_registered_interests_person_id').on(t.personId),
])

export type RegisteredInterest = typeof registeredInterests.$inferSelect

export const questionStats = pgTable('question_stats', {
  id: serial('id').primaryKey(),
  personId: text('person_id').notNull(),
  year: smallint('year').notNull(),
  month: smallint('month').notNull(),
  writtenCount: integer('written_count').notNull().default(0),
  oralCount: integer('oral_count').notNull().default(0),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  unique('question_stats_person_id_year_month_mandate_key').on(t.personId, t.year, t.month, t.mandate),
  foreignKey({ name: 'question_stats_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
])

export type QuestionStat = typeof questionStats.$inferSelect

export const memberRoleHistory = pgTable('member_role_history', {
  id: serial('id').primaryKey(),
  personId: text('person_id').notNull(),
  affiliationId: text('affiliation_id').notNull().unique('member_role_history_affiliation_id_key'),
  roleType: text('role_type').notNull(),
  role: text('role').notNull(),
  organisation: text('organisation'),
  organisationId: text('organisation_id'),
  startDate: date('start_date').notNull(),
  endDate: date('end_date'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (t) => [
  foreignKey({ name: 'member_role_history_person_id_fkey', columns: [t.personId], foreignColumns: [people.personId] }),
  index('idx_member_role_history_person_id').on(t.personId),
  index('idx_member_role_history_start_date').on(t.startDate),
])

export const plenaryDiary = pgTable('plenary_diary', {
  eventId: text('event_id').primaryKey(),
  eventDate: date('event_date').notNull(),
  eventType: text('event_type').notNull(),
  organisationName: text('organisation_name'),
  startTime: timestamp('start_time', { withTimezone: true }).notNull(),
  endTime: timestamp('end_time', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const plenaryItems = pgTable('plenary_items', {
  documentId: text('document_id').primaryKey(),
  title: text('title').notNull(),
  plenaryDate: date('plenary_date').notNull(),
  plenaryType: text('plenary_type').notNull(),
  plenaryTypeId: text('plenary_type_id').notNull(),
  motionCategory: text('motion_category'),
  motionCategoryId: text('motion_category_id'),
  text: text('text'),
  tabledDate: date('tabled_date'),
  mandate: text('mandate').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

