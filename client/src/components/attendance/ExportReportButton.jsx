import { Download } from 'lucide-react'
import Button from '@/components/ui/Button'
import { downloadCsv, toCsv } from '@/utils/csv'

const REPORT_COLUMNS = [
  { header: 'Employee ID', getValue: (record) => record.id },
  { header: 'Name', getValue: (record) => record.name },
  { header: 'Department', getValue: (record) => record.department },
  { header: 'Status', getValue: (record) => record.status },
  { header: 'Check in', getValue: (record) => record.checkIn },
  { header: 'Check out', getValue: (record) => record.checkOut },
]

export default function ExportReportButton({ day, records }) {
  return (
    <Button
      variant="secondary"
      onClick={() => downloadCsv(`attendance-demo-${day}.csv`, toCsv(REPORT_COLUMNS, records))}
    >
      <Download aria-hidden="true" className="size-4" />
      Export CSV
    </Button>
  )
}
