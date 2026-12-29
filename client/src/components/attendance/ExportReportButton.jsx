import { Download } from 'lucide-react'
import Button from '@/components/ui/Button'
import { ATTENDANCE_STATUS } from '@/constants/attendance'
import { downloadCsv, toCsv } from '@/utils/csv'
import { formatPercent, formatTime } from '@/utils/format'

const REPORT_COLUMNS = [
  { header: 'Employee ID', getValue: (record) => record.id },
  { header: 'Name', getValue: (record) => record.name },
  { header: 'Status', getValue: (record) => ATTENDANCE_STATUS[record.status].label },
  {
    header: 'Marked at',
    getValue: (record) => (record.markedAt ? formatTime(new Date(record.markedAt)) : ''),
  },
  {
    header: 'Confidence',
    getValue: (record) => (record.confidence ? formatPercent(record.confidence) : ''),
  },
  { header: 'Source', getValue: (record) => record.sourceLabel },
]

export default function ExportReportButton({ day, records }) {
  return (
    <Button
      variant="secondary"
      onClick={() => downloadCsv(`attendance-${day}.csv`, toCsv(REPORT_COLUMNS, records))}
    >
      <Download aria-hidden="true" className="size-4" />
      Export CSV
    </Button>
  )
}
