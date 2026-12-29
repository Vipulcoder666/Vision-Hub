import { useState } from 'react'
import DetectionWorkspace from '@/components/detection/DetectionWorkspace'
import HistoryTable from '@/components/detection/HistoryTable'
import HumanDetectionStats from '@/components/detection/HumanDetectionStats'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { DURATION_COLUMN, SOURCE_COLUMN, STARTED_COLUMN } from '@/constants/historyColumns'
import { getProject } from '@/constants/projects'
import { useDetectionSession } from '@/hooks/useDetectionSession'
import { useVideoSource } from '@/hooks/useVideoSource'
import { getHumanDetectionHistory, subscribeToHumanDetection } from '@/services/humanDetectionService'
import { formatNumber, formatPercent } from '@/utils/format'

const project = getProject('human-detection')

const HISTORY_COLUMNS = [
  SOURCE_COLUMN,
  STARTED_COLUMN,
  DURATION_COLUMN,
  {
    key: 'totalPeople',
    header: 'People',
    align: 'right',
    render: (row) => formatNumber(row.totalPeople),
  },
  {
    key: 'confidence',
    header: 'Confidence',
    align: 'right',
    render: (row) => formatPercent(row.confidence),
  },
]

export default function HumanDetectionPage() {
  const [finishedSessions, setFinishedSessions] = useState([])
  const { isRunning, result, start, stop } = useDetectionSession(subscribeToHumanDetection)
  const videoSource = useVideoSource({ onDisconnect: stopDetection })

  function stopDetection() {
    const session = stop()
    // Sessions stopped before the first result have nothing to record.
    if (!session?.result) return

    const { result: lastResult, ...details } = session
    setFinishedSessions((sessions) => [
      { ...details, totalPeople: lastResult.totalPeople, confidence: lastResult.confidence },
      ...sessions,
    ])
  }

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8">
        <DetectionWorkspace
          videoSource={videoSource}
          isRunning={isRunning}
          onStart={() => start(videoSource.source.label)}
          onStop={stopDetection}
        />
      </div>

      <section aria-labelledby="results-heading" className="mt-10">
        <SectionHeading
          id="results-heading"
          title="Results"
          note={result && !isRunning ? 'Demo data from the last session' : 'Demo data'}
        />
        <HumanDetectionStats result={result} />
      </section>

      <section aria-labelledby="history-heading" className="mt-10">
        <SectionHeading
          id="history-heading"
          title="Detection history"
          note="Demo data. New sessions are cleared when you leave this page."
        />
        <HistoryTable
          caption="Detection history"
          columns={HISTORY_COLUMNS}
          loadRows={getHumanDetectionHistory}
          newRows={finishedSessions}
          emptyTitle="No sessions yet"
        />
      </section>
    </>
  )
}
