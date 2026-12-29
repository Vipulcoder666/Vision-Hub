import { History } from 'lucide-react'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import { useAsyncData } from '@/hooks/useAsyncData'

/** Shows `newRows` from this visit above the saved rows returned by `loadRows`. */
export default function HistoryTable({ caption, columns, loadRows, newRows, emptyTitle }) {
  const { status, data: savedRows, retry } = useAsyncData(loadRows)

  return (
    <div className="rounded-md border border-line bg-surface">
      {status === 'loading' && <LoadingState label="Loading history" />}
      {status === 'error' && <ErrorState title="Could not load the history" onRetry={retry} />}
      {status === 'success' && (
        <DataTable
          caption={caption}
          columns={columns}
          rows={[...newRows, ...savedRows]}
          emptyState={<EmptyState icon={History} title={emptyTitle} />}
        />
      )}
    </div>
  )
}
