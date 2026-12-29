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
import { formatNumber } from '@/utils/format'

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
]

export default function HumanDetectionPage() {
  const [finishedSessions, setFinishedSessions] = useState([])
  const session = useDetectionSession(subscribeToHumanDetection, { onInterrupted: stopDetection })
  const { isRunning, result, start, stop } = session
  const videoSource = useVideoSource({ onDisconnect: stopDetection })

  function stopDetection() {
    const summary = stop()
    // Sessions stopped before the first result have nothing to record.
    if (!summary?.result) return

    const { result: lastResult, ...details } = summary
    setFinishedSessions((sessions) => [
      { ...details, totalPeople: lastResult.totalPeople },
      ...sessions,
    ])
  }

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8">
        <DetectionWorkspace
          videoSource={videoSource}
          session={session}
          onStart={() => start(videoSource.source)}
          onStop={stopDetection}
        />
      </div>

      <section aria-labelledby="results-heading" className="mt-10">
        <SectionHeading
          id="results-heading"
          title="Results"
          note={result && !isRunning ? 'From the last session' : undefined}
        />
        <HumanDetectionStats result={result} />
      </section>

      <section aria-labelledby="history-heading" className="mt-10">
        <SectionHeading id="history-heading" title="Detection history" />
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
