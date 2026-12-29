import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import { formatNumber, formatPercent } from '@/utils/format'

const NO_VALUE = '–'

export default function HumanDetectionStats({ result }) {
  return (
    <StatGrid columns={4}>
      <StatCard label="Total people" value={result ? formatNumber(result.totalPeople) : NO_VALUE} />
      <StatCard label="In frame" value={result?.peopleInFrame ?? NO_VALUE} />
      <StatCard label="Confidence" value={result?.confidence ? formatPercent(result.confidence) : NO_VALUE} />
      <StatCard label="AI FPS" value={result?.framesPerSecond ?? NO_VALUE} />
    </StatGrid>
  )
}
