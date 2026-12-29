import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import { formatNumber, formatPercent } from '@/utils/format'
import { getCompliance, getTotalPeople } from '@/utils/safetyCap'

const NO_VALUE = '–'

export default function SafetyCapStats({ result }) {
  const compliance = result && getCompliance(result)

  return (
    <StatGrid columns={4}>
      <StatCard
        label="People detected"
        value={result ? formatNumber(getTotalPeople(result)) : NO_VALUE}
        note={
          result && `${formatPercent(result.confidence)} confidence, ${result.framesPerSecond} FPS`
        }
      />
      <StatCard label="Wearing helmet" value={result ? formatNumber(result.withHelmet) : NO_VALUE} />
      <StatCard
        label="Helmet missing"
        value={result ? formatNumber(result.withoutHelmet) : NO_VALUE}
        tone={result?.withoutHelmet > 0 ? 'danger' : 'default'}
      />
      <StatCard
        label="Compliance"
        value={compliance === null ? NO_VALUE : formatPercent(compliance)}
      />
    </StatGrid>
  )
}
