import { CalendarDays } from 'lucide-react'
import { lazy, Suspense } from 'react'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import { useAsyncData } from '@/hooks/useAsyncData'
import { getAttendanceHistory } from '@/services/attendanceService'
import { formatDay, formatPercent } from '@/utils/format'

// Recharts is large, so it loads only when a chart is shown.
const AttendanceChart = lazy(() => import('@/components/attendance/AttendanceChart'))

export default function AttendanceHistory({ onSelectDay }) {
  const { status, data: history, retry } = useAsyncData(getAttendanceHistory)

  if (status === 'loading') return <LoadingState label="Loading history" />
  if (status === 'error') return <ErrorState title="Could not load the history" onRetry={retry} />

  if (history.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No past attendance yet"
        description="Days on which somebody was marked are listed here from the next day."
      />
    )
  }

  const columns = [
    { key: 'day', header: 'Date', render: (row) => formatDay(row.day) },
    { key: 'present', header: 'Present', align: 'right' },
    { key: 'absent', header: 'Absent', align: 'right' },
    { key: 'rate', header: 'Attendance', align: 'right', render: (row) => formatPercent(row.rate) },
    {
      key: 'view',
      header: <span className="sr-only">Action</span>,
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => onSelectDay(row.day)}
          className="-mx-2 -my-1.5 rounded px-2 py-1.5 font-medium text-accent transition-colors hover:bg-raised hover:text-accent-hover"
        >
          View<span className="sr-only"> {formatDay(row.day)}</span>
        </button>
      ),
    },
  ]

  return (
    <>
      <div className="border-b border-line p-5">
        <p className="mb-4 text-sm text-muted">Employees present</p>
        <div className="min-h-55">
          <Suspense fallback={<LoadingState label="Loading chart" />}>
            <AttendanceChart history={history} />
          </Suspense>
        </div>
      </div>
      <DataTable caption="Attendance history" columns={columns} rows={history} />
    </>
  )
}
