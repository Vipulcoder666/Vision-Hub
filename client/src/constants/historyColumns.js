import { formatDateTime, formatDuration } from '@/utils/format'

export const SOURCE_COLUMN = { key: 'sourceLabel', header: 'Source', truncate: true }

export const STARTED_COLUMN = {
  key: 'startedAt',
  header: 'Started',
  render: (row) => formatDateTime(row.startedAt),
}

export const DURATION_COLUMN = {
  key: 'durationSeconds',
  header: 'Duration',
  align: 'right',
  render: (row) => formatDuration(row.durationSeconds),
}
