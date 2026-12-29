import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import { PROJECTS } from '@/constants/projects'
import { formatNumber } from '@/utils/format'

export default function OverviewStats({ activeSessions, totalDetections }) {
  return (
    <StatGrid columns={3}>
      <StatCard label="Available projects" value={PROJECTS.length} />
      <StatCard label="Active sessions" value={formatNumber(activeSessions)} note="Demo data" />
      <StatCard label="Total detections" value={formatNumber(totalDetections)} note="Demo data" />
    </StatGrid>
  )
}
