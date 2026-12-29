import { useState } from 'react'
import DetectionWorkspace from '@/components/detection/DetectionWorkspace'
import HistoryTable from '@/components/detection/HistoryTable'
import SafetyCapStats from '@/components/detection/SafetyCapStats'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { DURATION_COLUMN, SOURCE_COLUMN, STARTED_COLUMN } from '@/constants/historyColumns'
import { getProject } from '@/constants/projects'
import { useDetectionSession } from '@/hooks/useDetectionSession'
import { useVideoSource } from '@/hooks/useVideoSource'
import { getSafetyCapHistory, subscribeToSafetyCap } from '@/services/safetyCapService'
import { formatNumber, formatPercent } from '@/utils/format'
import { getCompliance, getTotalPeople } from '@/utils/safetyCap'

const project = getProject('safety-cap-detection')

const HISTORY_COLUMNS = [
  SOURCE_COLUMN,
  STARTED_COLUMN,
  DURATION_COLUMN,
  {
    key: 'people',
    header: 'People',
    align: 'right',
    render: (row) => formatNumber(getTotalPeople(row)),
  },
  { key: 'withoutHelmet', header: 'Helmet missing', align: 'right' },
  {
    key: 'compliance',
    header: 'Compliance',
    align: 'right',
    render: (row) => {
      const compliance = getCompliance(row)
      return compliance === null ? '–' : formatPercent(compliance)
    },
  },
]

export default function SafetyCapPage() {
  const [finishedSessions, setFinishedSessions] = useState([])
  const session = useDetectionSession(subscribeToSafetyCap, { onInterrupted: stopDetection })
  const { isRunning, result, start, stop } = session
  const videoSource = useVideoSource({ onDisconnect: stopDetection })

  function stopDetection() {
    const summary = stop()
    if (!summary?.result) return

    const { result: lastResult, ...details } = summary
    const { withHelmet, withoutHelmet } = lastResult
    setFinishedSessions((sessions) => [{ ...details, withHelmet, withoutHelmet }, ...sessions])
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
        <SafetyCapStats result={result} />
      </section>

      <section aria-labelledby="history-heading" className="mt-10">
        <SectionHeading id="history-heading" title="Detection history" />
        <HistoryTable
          caption="Detection history"
          columns={HISTORY_COLUMNS}
          loadRows={getSafetyCapHistory}
          newRows={finishedSessions}
          emptyTitle="No sessions yet"
        />
      </section>
    </>
  )
}
