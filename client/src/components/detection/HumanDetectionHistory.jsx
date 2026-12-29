import { History } from 'lucide-react'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import { useAsyncData } from '@/hooks/useAsyncData'
import { getHumanDetectionHistory } from '@/services/humanDetectionService'
import { formatDateTime, formatDuration, formatNumber, formatPercent } from '@/utils/format'

const COLUMNS = [
  {
    key: 'sourceLabel',
    header: 'Source',
    render: (row) => (
      <span className="block max-w-56 truncate" title={row.sourceLabel}>
        {row.sourceLabel}
      </span>
    ),
  },
  { key: 'startedAt', header: 'Started', render: (row) => formatDateTime(row.startedAt) },
  {
    key: 'durationSeconds',
    header: 'Duration',
    align: 'right',
    render: (row) => formatDuration(row.durationSeconds),
  },
  {
    key: 'totalPeople',
    header: 'People',
    align: 'right',
    render: (row) => formatNumber(row.totalPeople),
  },
  {
    key: 'confidence',
    header: 'Confidence',
    align: 'right',
    render: (row) => formatPercent(row.confidence),
  },
]

export default function HumanDetectionHistory({ newSessions }) {
  const { status, data: savedSessions, retry } = useAsyncData(getHumanDetectionHistory)

  if (status === 'loading') return <LoadingState label="Loading history" />
  if (status === 'error') return <ErrorState title="Could not load the history" onRetry={retry} />

  return (
    <DataTable
      caption="Detection history"
      columns={COLUMNS}
      rows={[...newSessions, ...savedSessions]}
      emptyState={
        <EmptyState
          icon={History}
          title="No sessions yet"
          description="Finished detection sessions will be listed here."
        />
      }
    />
  )
}
