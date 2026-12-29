import { History } from 'lucide-react'
import { useState } from 'react'
import DetectionWorkspace from '@/components/detection/DetectionWorkspace'
import HumanDetectionStats from '@/components/detection/HumanDetectionStats'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { DURATION_COLUMN, SOURCE_COLUMN, STARTED_COLUMN } from '@/constants/historyColumns'
import { getProject } from '@/constants/projects'
import { useDetectionSession } from '@/hooks/useDetectionSession'
import { useVideoSource } from '@/hooks/useVideoSource'
import { subscribeToHumanDetection } from '@/services/humanDetectionService'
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
        <SectionHeading
          id="history-heading"
          title="Detection history"
          note="Cleared when you leave this page"
        />
        <div className="rounded-md border border-line bg-surface">
          <DataTable
            caption="Detection history"
            columns={HISTORY_COLUMNS}
            rows={finishedSessions}
            emptyState={
              <EmptyState
                icon={History}
                title="No sessions yet"
                description="Finished detection sessions are listed here."
              />
            }
          />
        </div>
      </section>
    </>
  )
}
