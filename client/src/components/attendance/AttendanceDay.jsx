import { CalendarOff, Users } from 'lucide-react'
import { useCallback } from 'react'
import ExportReportButton from '@/components/attendance/ExportReportButton'
import DataTable from '@/components/ui/DataTable'
import EmployeesLink from '@/components/employees/EmployeesLink'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import StatusBadge from '@/components/ui/StatusBadge'
import { ATTENDANCE_STATUS } from '@/constants/attendance'
import { useAsyncData } from '@/hooks/useAsyncData'
import { getAttendance } from '@/services/attendanceService'
import { applyMarks, summariseAttendance } from '@/utils/attendance'
import { formatDay, formatPercent, formatTime } from '@/utils/format'

const NO_VALUE = '–'

const COLUMNS = [
  { key: 'name', header: 'Employee' },
  { key: 'id', header: 'ID' },
  {
    key: 'status',
    header: 'Status',
    render: (row) => {
      const { label, tone } = ATTENDANCE_STATUS[row.status]
      return <StatusBadge tone={tone}>{label}</StatusBadge>
    },
  },
  {
    key: 'markedAt',
    header: 'Marked at',
    render: (row) => (row.markedAt ? formatTime(new Date(row.markedAt)) : NO_VALUE),
  },
  {
    key: 'confidence',
    header: 'Confidence',
    align: 'right',
    render: (row) => (row.confidence ? formatPercent(row.confidence) : NO_VALUE),
  },
  { key: 'sourceLabel', header: 'Source', truncate: true },
]

/** `marks` are recognitions from this page that the loaded records do not include yet. */
export default function AttendanceDay({ day, isToday, marks }) {
  const loadDay = useCallback(() => getAttendance(day), [day])
  const { status, data, retry } = useAsyncData(loadDay)

  if (status === 'loading') return <Panel><LoadingState label="Loading attendance" /></Panel>
  if (status === 'error') {
    return <Panel><ErrorState title="Could not load attendance" onRetry={retry} /></Panel>
  }

  if (data.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={isToday ? Users : CalendarOff}
          title={isToday ? 'No employees yet' : `No attendance for ${formatDay(day)}`}
          description={
            isToday
              ? 'Add employees with their photos, so the camera can recognise them.'
              : 'No employees were added by this date.'
          }
          action={isToday && <EmployeesLink />}
        />
      </Panel>
    )
  }

  const records = applyMarks(data, marks)
  const summary = summariseAttendance(records)

  return (
    <>
      <StatGrid columns={4}>
        <StatCard label="Total employees" value={summary.total} />
        <StatCard label="Present" value={summary.present} />
        <StatCard label={isToday ? 'Not marked yet' : 'Absent'} value={summary.absent} />
        <StatCard label="Attendance" value={formatPercent(summary.rate)} />
      </StatGrid>

      <div className="mt-4 flex justify-end">
        <ExportReportButton day={day} records={records} />
      </div>
      <div className="mt-4">
        <Panel>
          <DataTable caption={`Attendance for ${formatDay(day)}`} columns={COLUMNS} rows={records} />
        </Panel>
      </div>
    </>
  )
}

function Panel({ children }) {
  return <div className="rounded-md border border-line bg-surface">{children}</div>
}
