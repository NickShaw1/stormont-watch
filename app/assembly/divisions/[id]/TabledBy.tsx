'use client'

import { Fragment, useState } from 'react'
import { abbreviateParty } from '@/lib/format'
import styles from './divisionDetail.module.css'

const SHOW = 3

export default function TabledBy({ names, parties, suffix }: { names: string[]; parties: { party: string; count: number }[]; suffix: string | null }) {
  const [open, setOpen] = useState(false)
  const extra = names.length - SHOW
  const shown = open || extra <= 0 ? names : names.slice(0, SHOW)
  return (
    <>
      {parties.map(({ party, count }) => (
        <Fragment key={party}>
          <span className={`party-pill ${styles.creditParty}`} data-party={abbreviateParty(party)} title={party}>
            {party === 'Independent' ? party : abbreviateParty(party)}{names.length > 1 && ` ${count}`}
          </span>{' '}
        </Fragment>
      ))}
      {shown.map((name, i) => (
        <Fragment key={i}>
          <span className={styles.creditName}>{name}{(i < shown.length - 1 || suffix) && ','}</span>{' '}
        </Fragment>
      ))}
      {suffix && <span className={styles.creditSub}>{suffix}</span>}
      {extra > 0 && (
        <button type="button" className={styles.moreBtn} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show fewer' : `+${extra} more`}
        </button>
      )}
    </>
  )
}
