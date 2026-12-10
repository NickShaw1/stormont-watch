export const dynamic = 'force-static'

import type { Metadata } from 'next'
import AttendancePageBody from './AttendancePageBody'
import { CURRENT_MANDATE } from '@/lib/constants/mandates'

export const metadata: Metadata = {
  title: 'MLA Attendance',
  description: `All current MLAs except the Speaker, ranked by share of divisions voted in during the ${CURRENT_MANDATE.label} Northern Ireland Assembly mandate.`,
  openGraph: {
    title: 'MLA Attendance - Stormont Watch',
    description: `All current MLAs except the Speaker, ranked by share of divisions voted in during the ${CURRENT_MANDATE.label} Northern Ireland Assembly mandate.`,
    images: [{ url: 'https://www.stormontwatch.com/opengraph-image-v2.png', width: 1200, height: 630, alt: 'Stormont Watch: NI Assembly Transparency' }],
  },
  alternates: { canonical: 'https://www.stormontwatch.com/assembly/attendance' },
}

export default function AttendancePage() {
  return <AttendancePageBody mandate={CURRENT_MANDATE} basePath="" />
}
