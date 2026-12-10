export const dynamic = 'force-static'

import type { Metadata } from 'next'
import { mandateById } from '@/lib/constants/mandates'
import AttendancePageBody from '@/app/assembly/attendance/AttendancePageBody'

const mandate = mandateById('2027-2032')!

export const metadata: Metadata = {
  title: `MLA Attendance - ${mandate.label} archive`,
  description: `Share of divisions voted in by MLAs during the ${mandate.label} mandate.`,
}

export default function ArchiveAttendancePage() {
  return <AttendancePageBody mandate={mandate} basePath="/archive/2027-2032" />
}
