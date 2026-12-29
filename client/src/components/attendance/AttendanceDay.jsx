import { CalendarOff } from 'lucide-react'
import { useCallback } from 'react'
import ExportReportButton from '@/components/attendance/ExportReportButton'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import SectionHeading from '@/components/ui/SectionHeading'
import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import StatusBadge from '@/components/ui/StatusBadge'
import { useAsyncData } from '@/hooks/useAsyncData'
import { getAttendance } from '@/services/attendanceService'
import { formatDay, formatPercent } from '@/utils/format'

const NO_VALUE = '–'

const COLUMNS = [
  { key: 'name', header: 'Employee' },
  { key: 'id', header: 'ID' },
  { key: 'department', header: 'Department' },
  {
    key: 'status',
    header: 'Status',
    render: ({ status }) =>
      status === 'present' ? (
        <StatusBadge tone="success">Present</StatusBadge>
      ) : (
        <StatusBadge tone="danger">Absent</StatusBadge>
      ),
  },
  { key: 'checkIn', header: 'Check in', align: 'right', render: (row) => row.checkIn ?? NO_VALUE },
  { key: 'checkOut', header: 'Check out', align: 'right', render: (row) => row.checkOut ?? NO_VALUE },
]

export default function AttendanceDay({ day }) {
  const loadDay = useCallback(() => getAttendance(day), [day])
  const { status, data, retry } = useAsyncData(loadDay)

  if (status === 'loading') return <Panel><LoadingState label="Loading attendance" /></Panel>
  if (status === 'error') {
    return <Panel><ErrorState title="Could not load attendance" onRetry={retry} /></Panel>
  }

  const { records, summary } = data

  if (records.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={CalendarOff}
          title={`No attendance for ${formatDay(day)}`}
          description="Sundays are not working days. Choose another date."
        />
      </Panel>
    )
  }

  return (
    <>
      <StatGrid columns={4}>
        <StatCard label="Total employees" value={summary.total} />
        <StatCard label="Present" value={summary.present} />
        <StatCard label="Absent" value={summary.absent} />
        <StatCard label="Attendance" value={formatPercent(summary.rate)} />
      </StatGrid>

      <section aria-labelledby="employees-heading" className="mt-10">
        <SectionHeading
          id="employees-heading"
          title="Employees"
          note={`Demo data for ${formatDay(day)}`}
          action={<ExportReportButton day={day} records={records} />}
        />
        <Panel>
          <DataTable caption={`Attendance for ${formatDay(day)}`} columns={COLUMNS} rows={records} />
        </Panel>
      </section>
    </>
  )
}

function Panel({ children }) {
  return <div className="rounded-md border border-line bg-surface">{children}</div>
}
