'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Flag, UserMinus, X } from 'lucide-react'
import MlaPhoto from '@/components/MlaPhoto'
import PartyName from '@/components/PartyName'
import SheetSelect from '@/app/assembly/mlas/[id]/SheetSelect'
import { formatMemberName, abbreviateParty, partyBorderColor, formatConstituency, orderedParties } from '@/lib/format'
import { useMandate } from '@/components/MandateContext'
import { rankRows } from './rankUtils'
import styles from './statsKit.module.css'

export interface RankRow {
  id: string
  fullName: string
  party: string | null
  constituency: string | null
  imgUrl: string | null
  value: number
  display: string
  rank: string | number | null
  note?: string
  detail?: string
  service?: string
}

interface Props {
  rows: RankRow[]
  ariaLabel: string
  countSuffix?: string
  toolbarTop?: React.ReactNode
  toolbar?: React.ReactNode
  note?: React.ReactNode | ((activeParty: string) => React.ReactNode)
  after?: (activeParty: string) => React.ReactNode
  dirty?: boolean
  onClear?: () => void
  showService?: boolean
  filterable?: boolean
  partyOptions?: string[]
  cards?: boolean
  detailUnit?: string
}

const partyShort = (p: string) => abbreviateParty(p) || p

export default function RankingList({ rows, ariaLabel, countSuffix = '', toolbarTop, toolbar, note, after, dirty = false, onClear, showService = false, filterable = true, partyOptions, cards = false, detailUnit = '' }: Props) {
  const { basePath } = useMandate()
  const [party, setParty] = useState('ALL')
  const parties = partyOptions ?? orderedParties(rows)
  const active = party === 'ALL' || parties.includes(party) ? party : 'ALL'
  const shown = active === 'ALL' ? rows : rankRows(rows.filter((r) => r.party === active), (r) => r.value)
  const max = Math.max(1, ...rows.map((r) => r.value))
  const counts = new Map(parties.map((p) => [p, rows.filter((r) => r.party === p).length]))
  const noteNode = typeof note === 'function' ? note(active) : note
  const clearButton =
    active !== 'ALL' || dirty ? (
      <button type="button" className={styles.rlClear} onClick={() => { setParty('ALL'); onClear?.() }}>
        <X size={16} strokeWidth={2} aria-hidden="true" />Clear filters
      </button>
    ) : null

  return (
    <div className={styles.rlWrap}>
      {(toolbar || filterable) && (
        <div className={styles.rlToolbar}>
          {toolbarTop && (
            <div className={styles.rlToolbarRow}>
              {toolbarTop}
              {clearButton && <span className={styles.rlTopClear}>{clearButton}</span>}
            </div>
          )}
          {toolbar}
          {filterable && parties.length > 1 && (
            <div className={styles.rlField}>
              <span className={styles.rlFieldLabel}>Party</span>
              <div className={`${styles.chipRow} ${styles.rlChips}`} role="group" aria-label="Filter by party">
                <button type="button" className={styles.chipBtn} aria-pressed={active === 'ALL'} onClick={() => setParty('ALL')}>
                  All<span className={`${styles.chipCount} ${styles.chipCountAll}`}>{rows.length}</span>
                </button>
                {parties.map((p) => (
                  <button key={p} type="button" className={styles.chipBtn} aria-pressed={active === p} title={p} disabled={(counts.get(p) ?? 0) === 0 && active !== p} onClick={() => setParty(p)}>
                    <i className={styles.chipDot} style={{ background: partyBorderColor(p) }} aria-hidden="true" />
                    {partyShort(p)}<span className={styles.chipCount}>{counts.get(p)}</span>
                  </button>
                ))}
              </div>
              <div className={styles.rlSheet}>
                <SheetSelect
                  className={styles.phoneSwitch}
                  options={[
                    { key: 'ALL', label: 'All parties', icon: Flag, meta: `${rows.length}`, color: 'var(--sw-accent-solid)' },
                    ...parties.filter((p) => (counts.get(p) ?? 0) > 0 || active === p).map((p) => ({ key: p, label: partyShort(p), icon: Flag, meta: `${counts.get(p)}`, color: partyBorderColor(p) })),
                  ]}
                  value={active}
                  onPick={setParty}
                  eyebrow="Party"
                  title="Filter by party"
                  headIcon={Flag}
                />
              </div>
            </div>
          )}
          <div className={styles.rlCountRow}>
            <p className={styles.rlCount} aria-live="polite" aria-atomic="true">
              <strong>{shown.length}</strong> {active === 'ALL' ? '' : `${partyShort(active)} `}MLA{shown.length !== 1 ? 's' : ''}{countSuffix && <span className={styles.rlCountSuffix}>{countSuffix}</span>}
            </p>
            {toolbarTop ? clearButton && <span className={styles.rlCountClear}>{clearButton}</span> : clearButton}
          </div>
          {noteNode && <div className={styles.rlNoteTop}>{noteNode}</div>}
        </div>
      )}

      <ol className={cards ? styles.rcGrid : styles.rlList} aria-label={ariaLabel}>
        {shown.map((r) => cards ? (
          <li key={r.id} className={styles.rcCard} style={{ ['--pc' as string]: partyBorderColor(r.party) }}>
            <span className={styles.rlRank}>{r.rank ?? '-'}</span>
            <span className={styles.rankPhoto}><MlaPhoto name={r.fullName} imgUrl={r.imgUrl ?? ''} size={128} decorative square personId={r.id} /></span>
            <span className={styles.rcWho}>
              <Link href={`${basePath}/assembly/mlas/${r.id}`} className={styles.rlName}>{formatMemberName(r.fullName)}</Link>
              <span className={styles.rcMeta}>
                {r.party && <span className="party-pill" data-party={abbreviateParty(r.party)}><PartyName party={r.party} /></span>}
                {r.constituency && <span className={styles.rcConst}>{formatConstituency(r.constituency)}</span>}
              </span>
            </span>
            <span className={styles.rcValue}>
              <b className={styles.rlNum}>{r.display}</b>
              {r.detail && <span className={styles.rcDetail}>{r.detail}{detailUnit && <span className={styles.rcUnit}> {detailUnit}</span>}</span>}
            </span>
            <span className={styles.rcBar} aria-hidden="true"><i style={{ width: `${Math.round((r.value / max) * 100)}%` }} /></span>
          </li>
        ) : (
          <li key={r.id} className={`${styles.rlRow} ${showService ? styles.rlWithService : ''}`} data-former={r.note ? '' : undefined} style={{ ['--pc' as string]: partyBorderColor(r.party) }}>
            <span className={styles.rlRank}>{r.rank ?? '-'}</span>
            <span className={styles.rankPhoto}><MlaPhoto name={r.fullName} imgUrl={r.imgUrl ?? ''} size={128} decorative square personId={r.id} /></span>
            <span className={styles.rlWho}>
              <Link href={`${basePath}/assembly/mlas/${r.id}`} className={styles.rlName}>{formatMemberName(r.fullName)}</Link>
              {r.note && (
                <span className={`${styles.leftPill} ${styles.rlNoteMobile}`}>
                  <UserMinus size={14} strokeWidth={2} aria-hidden="true" />
                  {r.note}
                </span>
              )}
              <span className={styles.rlMeta}>
                {r.party && <span className="party-pill" data-party={abbreviateParty(r.party)}><PartyName party={r.party} /></span>}
                {r.note && (
                  <span className={styles.leftPill}>
                    <UserMinus size={14} strokeWidth={2} aria-hidden="true" />
                    {r.note}
                  </span>
                )}
              </span>
              {r.detail && <span className={styles.rlDetail}>{r.detail}</span>}
              <span className={styles.rlMetaPhone}>
                {r.party && <i style={{ background: partyBorderColor(r.party) }} aria-hidden="true" />}
                <span>{r.party ? abbreviateParty(r.party) : ''}</span>
              </span>
            </span>
            <span className={styles.rlConst}>{r.constituency ? formatConstituency(r.constituency) : '-'}</span>
            {showService && <span className={styles.rlService}>{r.service ? `${r.service} service` : '-'}</span>}
            <span className={styles.rlValue}>
              <b className={styles.rlNum} data-muted={r.value === 0 ? '' : undefined}>{r.display}</b>
              {r.value > 0 && <span className={styles.rlBar} aria-hidden="true"><i style={{ width: `${Math.round((r.value / max) * 100)}%` }} /></span>}
            </span>
          </li>
        ))}
      </ol>
      {(toolbar || filterable) && noteNode && <div className={styles.rlNoteBottom}>{noteNode}</div>}
      {after?.(active)}
    </div>
  )
}
