import { Fragment } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import { abbreviateParty } from '@/lib/format'
import styles from './divisionDetail.module.css'

type PartyCount = { party: string; count: number }

function PartyTag({ party, count }: { party: string; count?: number }) {
  return (
    <span className={`party-pill ${styles.pfParty}`} data-party={abbreviateParty(party)} title={party}>
      {party === 'Independent' ? party : abbreviateParty(party)}{count ? ` ${count}` : ''}
    </span>
  )
}

export default function PhoneFacts({
  tablers,
  parties,
  committeeName,
  chairName,
  chairRole,
  billHref,
  reportUrl,
}: {
  tablers: string[]
  parties: PartyCount[]
  committeeName: string | null
  chairName: string | null
  chairRole: string | null
  billHref: string | null
  reportUrl: string | null
}) {
  return (
    <ul className={styles.phoneFacts} aria-label="Details">
      {tablers.length > 1 && (
        <li>
          <details className={styles.pfDetails}>
            <summary className={styles.pfRow}>
              <span className={styles.pfLabel}>Tabled by</span>
              <span className={styles.pfValue}>
                {parties.length > 0
                  ? <span className={styles.pfParties}>{parties.map((p) => <PartyTag key={p.party} {...p} />)}</span>
                  : `${tablers.length} MLAs`}
              </span>
              <ChevronDown className={styles.pfChevron} size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <p className={styles.pfNames}>
              {tablers.map((name, i) => (
                <Fragment key={i}><span className={styles.pfName}>{name}{i < tablers.length - 1 && ','}</span>{' '}</Fragment>
              ))}
            </p>
          </details>
        </li>
      )}
      {tablers.length === 1 && (
        <li className={styles.pfRow}>
          <span className={styles.pfLabel}>Tabled by</span>
          <span className={styles.pfValue}>
            <span className={styles.pfParties}>
              {parties[0] && <PartyTag party={parties[0].party} />}
              <span>{tablers[0]}</span>
            </span>
            {committeeName && <span className={styles.pfSub}>Chair of the {committeeName}</span>}
          </span>
        </li>
      )}
      {chairName && (
        <li className={styles.pfRow}>
          <span className={styles.pfLabel}>Chaired by</span>
          <span className={styles.pfValue}>
            {chairName}
            {chairRole && <span className={styles.pfSub}>{chairRole}</span>}
          </span>
        </li>
      )}
      {billHref && (
        <li>
          <Link href={billHref} className={`${styles.pfRow} ${styles.pfLink}`}>
            View bill
            <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
          </Link>
        </li>
      )}
      {reportUrl && (
        <li>
          <a href={reportUrl} target="_blank" rel="noopener noreferrer" className={`${styles.pfRow} ${styles.pfLink}`}>
            <span>Official Report<span className="sr-only"> (opens in a new tab)</span></span>
            <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
          </a>
        </li>
      )}
    </ul>
  )
}
