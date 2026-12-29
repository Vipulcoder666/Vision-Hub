import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import { formatPercent } from '@/utils/format'

const NO_VALUE = '–'

export default function FireSmokeStats({ result, isRunning }) {
  // A finished session says nothing about what the camera sees now.
  const current = isRunning ? result : null

  return (
    <StatGrid columns={4}>
      <HazardCard label="Fire" result={current} confidence={current?.fireConfidence} />
      <HazardCard label="Smoke" result={current} confidence={current?.smokeConfidence} />
      <StatCard label="Session alerts" value={result?.alerts.length ?? NO_VALUE} />
      <StatCard label="AI FPS" value={current?.framesPerSecond ?? NO_VALUE} />
    </StatGrid>
  )
}

function HazardCard({ label, result, confidence }) {
  if (!result) return <StatCard label={label} value={NO_VALUE} note="Not monitoring" />
  if (!confidence) return <StatCard label={label} value="Clear" tone="success" note="None visible" />

  return (
    <StatCard
      label={label}
      value="Detected"
      tone="danger"
      note={`${formatPercent(confidence)} confidence`}
    />
  )
}
