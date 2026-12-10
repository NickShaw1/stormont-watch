import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import MlaPhoto from '@/components/MlaPhoto'
import PartyName from '@/components/PartyName'
import { formatMemberName, abbreviateParty } from '@/lib/format'
import styles from './statsKit.module.css'

export interface ShellPerson {
  href: string
  personId: string
  fullName: string
  party: string | null
  constituency: string | null
  imgUrl: string | null
  value: string
  context: string
}

export interface ShellStat {
  tone: string
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>
  label: string
  figure?: React.ReactNode
  sub?: React.ReactNode
  person?: ShellPerson
}

export const rankTones = {
  green: styles.tnGreen,
  blue: styles.tnBlue,
  amber: styles.tnAmber,
  purple: styles.tnPurple,
  pink: styles.tnPink,
  teal: styles.tnTeal,
  coral: styles.tnCoral,
  indigo: styles.tnIndigo,
  grey: styles.tnGrey,
}

function TileHead({ s, linked = false }: { s: ShellStat; linked?: boolean }) {
  return (
    <span className={styles.hHead}>
      <span className={`${styles.iconTile} ${s.tone}`}><s.icon size={20} strokeWidth={2} aria-hidden="true" /></span>
      <span className={styles.hLabel}>{s.label}</span>
      {linked && <ArrowRight className={styles.rtArrow} size={20} strokeWidth={2} aria-hidden="true" />}
    </span>
  )
}

function PersonTile({ s, p }: { s: ShellStat; p: ShellPerson }) {
  return (
    <li className={`${styles.hItem} ${styles.rtPerson}`}>
      <Link href={p.href} className={styles.rtLink}>
        <TileHead s={s} linked />
        <span className={styles.rtRow}>
          <span className={styles.rtPhoto}><MlaPhoto name={p.fullName} imgUrl={p.imgUrl ?? ''} size={128} decorative square personId={p.personId} /></span>
          <span className={styles.rtWho}>
            <span className={styles.rtName}>{formatMemberName(p.fullName)}</span>
            {p.party && <span className="party-pill" data-party={abbreviateParty(p.party)}><PartyName party={p.party} /></span>}
          </span>
          <span className={styles.rtValue}>
            <span className={styles.hFigure}>{p.value}</span>
            <span className={styles.hSub}>{p.context}</span>
          </span>
        </span>
      </Link>
    </li>
  )
}

export default function RankingShell({ title, sub, stats, children }: { title: string; sub: React.ReactNode; stats: ShellStat[]; children: React.ReactNode }) {
  const hasPeople = stats.filter((s) => s.person).length >= 2
  return (
    <div className={styles.page}>
      <section className={`${styles.band} ${styles.bandPage}`} aria-labelledby="ranking-title">
        <div className="container">
          <header className={styles.head}>
            <span className={styles.eyebrow}>Rankings</span>
            <h1 className={styles.h1} id="ranking-title">{title}</h1>
            <p className={styles.headSub}>{sub}</p>
          </header>
          {stats.length > 0 && (
            <ul className={`${styles.headline} ${styles.headline3} ${hasPeople ? styles.rankTiles : styles.headlineRank}`} aria-label="Headline figures">
              {stats.map((s) =>
                s.person ? (
                  <PersonTile key={s.label} s={s} p={s.person} />
                ) : (
                  <li key={s.label} className={`${styles.hItem} ${hasPeople ? styles.rtTotal : ''}`}>
                    <TileHead s={s} />
                    <span className={hasPeople ? styles.rtValue : styles.rtPlain}>
                      <span className={styles.hFigure}>{s.figure}</span>
                      <span className={styles.hSub}>{s.sub}</span>
                    </span>
                  </li>
                ),
              )}
            </ul>
          )}
        </div>
      </section>
      <section className={`${styles.band} ${styles.bandTint}`} aria-label="Ranked list">
        <div className="container">
          <div className={styles.tile}>{children}</div>
        </div>
      </section>
    </div>
  )
}
