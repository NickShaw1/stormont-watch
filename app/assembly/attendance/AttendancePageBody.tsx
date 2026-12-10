import { Gauge, Crown, ArrowDown } from 'lucide-react'
import { getAverageAttendance, getMlaLeaderboard } from '@/lib/db/queries'
import RankingShell, { rankTones } from '../stats/RankingShell'
import RankingList from '../stats/RankingList'
import { rankRows } from '../stats/rankUtils'
import { type Mandate, sittingAdjective } from '@/lib/constants/mandates'

// Shared by the live route and archive routes; mandate/basePath vary per route.
export default async function AttendancePageBody({
  mandate,
  basePath,
}: {
  mandate: Mandate
  basePath: string
}) {
  const [leaderboard, average] = await Promise.all([
    getMlaLeaderboard(mandate.id),
    getAverageAttendance(mandate.id),
  ])

  const rows = leaderboard
    .map((m) => {
      const value = m.total > 0 ? Math.round((m.present / m.total) * 1000) / 10 : 0
      const votes = `${m.present.toLocaleString('en-GB')} of ${m.total.toLocaleString('en-GB')}`
      return {
        id: m.personId,
        fullName: m.fullName,
        party: m.party,
        constituency: m.constituency,
        imgUrl: m.imgUrl,
        value,
        display: `${value.toFixed(1)}%`,
        detail: votes,
        total: m.total,
      }
    })
    .sort((a, b) => b.value - a.value || b.total - a.total)

  const top = rows[0]
  const bottom = rows[rows.length - 1]

  return (
    <RankingShell
      title="MLA attendance"
      sub={<>Share of Assembly divisions voted in by every {sittingAdjective(mandate)} MLA since taking their seat in the {mandate.label} mandate. Excludes the Speaker. Divisions a Deputy Speaker chaired are not counted for them, as they cannot vote. Ministers may record lower attendance due to Executive responsibilities.</>}
      stats={rows.length > 0 ? [
        { tone: rankTones.green, icon: Gauge, label: 'Average attendance', figure: `${average.toFixed(1)}%`, sub: `across ${sittingAdjective(mandate)} MLAs` },
        { tone: rankTones.amber, icon: Crown, label: 'Highest attendance', person: { href: `${basePath}/assembly/mlas/${top.id}`, personId: top.id, fullName: top.fullName, party: top.party, constituency: top.constituency, imgUrl: top.imgUrl, value: top.display, context: `${top.detail} votes` } },
        { tone: rankTones.grey, icon: ArrowDown, label: 'Lowest attendance', person: { href: `${basePath}/assembly/mlas/${bottom.id}`, personId: bottom.id, fullName: bottom.fullName, party: bottom.party, constituency: bottom.constituency, imgUrl: bottom.imgUrl, value: bottom.display, context: `${bottom.detail} votes` } },
      ] : []}
    >
      <RankingList rows={rankRows(rows, r => r.value)} ariaLabel="MLA attendance ranked list" countSuffix=" on record" cards detailUnit="votes" />
    </RankingShell>
  )
}
