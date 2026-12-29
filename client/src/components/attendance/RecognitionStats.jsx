import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import { formatPercent } from '@/utils/format'

const NO_VALUE = '–'

export default function RecognitionStats({ result }) {
  const lastMark = result?.marks.at(-1)

  return (
    <StatGrid columns={4}>
      <StatCard
        label="Last marked"
        value={lastMark?.name ?? NO_VALUE}
        note={lastMark && `${formatPercent(lastMark.confidence)} confidence`}
      />
      <StatCard label="In frame" value={result?.peopleInFrame ?? NO_VALUE} />
      <StatCard label="Unknown people" value={result?.unknownPeople ?? NO_VALUE} />
      <StatCard label="AI FPS" value={result?.framesPerSecond ?? NO_VALUE} />
    </StatGrid>
  )
}
