import StatCard from '@/components/ui/StatCard'
import { PROJECTS } from '@/constants/projects'
import { formatNumber } from '@/utils/format'

export default function OverviewStats({ activeSessions, totalDetections }) {
  return (
    <dl className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-3">
      <StatCard label="Available projects" value={PROJECTS.length} />
      <StatCard label="Active sessions" value={formatNumber(activeSessions)} note="Demo data" />
      <StatCard label="Total detections" value={formatNumber(totalDetections)} note="Demo data" />
    </dl>
  )
}
