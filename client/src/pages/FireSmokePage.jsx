import { useState } from 'react'
import DetectionWorkspace from '@/components/detection/DetectionWorkspace'
import FireSmokeStats from '@/components/detection/FireSmokeStats'
import HistoryTable from '@/components/detection/HistoryTable'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import StatusBadge from '@/components/ui/StatusBadge'
import { SOURCE_COLUMN } from '@/constants/historyColumns'
import { getProject } from '@/constants/projects'
import { useDetectionSession } from '@/hooks/useDetectionSession'
import { useVideoSource } from '@/hooks/useVideoSource'
import { getFireSmokeAlerts, subscribeToFireSmoke } from '@/services/fireSmokeService'
import { formatDateTime, formatPercent } from '@/utils/format'

const project = getProject('fire-smoke-detection')

const HAZARDS = {
  fire: { label: 'Fire', tone: 'danger' },
  smoke: { label: 'Smoke', tone: 'warning' },
}

const ALERT_COLUMNS = [
  {
    key: 'type',
    header: 'Alert',
    render: ({ type }) => <StatusBadge tone={HAZARDS[type].tone}>{HAZARDS[type].label}</StatusBadge>,
  },
  { key: 'detectedAt', header: 'Detected', render: (row) => formatDateTime(row.detectedAt) },
  SOURCE_COLUMN,
  {
    key: 'confidence',
    header: 'Confidence',
    align: 'right',
    render: (row) => formatPercent(row.confidence),
  },
]

const withSource = (alerts, sourceLabel) => alerts.map((alert) => ({ ...alert, sourceLabel }))

export default function FireSmokePage() {
  const [savedAlerts, setSavedAlerts] = useState([])
  const session = useDetectionSession(subscribeToFireSmoke)
  const { isRunning, result, start, stop } = session
  const videoSource = useVideoSource({ onDisconnect: stopDetection })

  const liveAlerts =
    isRunning && result ? withSource(result.alerts, videoSource.source?.label) : []
  const latestAlert = liveAlerts[0]

  function stopDetection() {
    const summary = stop()
    if (!summary?.result) return
    setSavedAlerts((alerts) => [
      ...withSource(summary.result.alerts, summary.sourceLabel),
      ...alerts,
    ])
  }

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8">
        <DetectionWorkspace
          videoSource={videoSource}
          isDemo
          session={session}
          onStart={() => start(videoSource.source)}
          onStop={stopDetection}
        />
      </div>

      <section aria-labelledby="status-heading" className="mt-10">
        <SectionHeading id="status-heading" title="Current status" note="Demo data" />
        <FireSmokeStats result={result} isRunning={isRunning} />
        <p role="alert" className="sr-only">
          {latestAlert && `Demo alert: ${HAZARDS[latestAlert.type].label} detected`}
        </p>
      </section>

      <section aria-labelledby="alerts-heading" className="mt-10">
        <SectionHeading
          id="alerts-heading"
          title="Alert history"
          note="Demo data. New alerts are cleared when you leave this page."
        />
        <HistoryTable
          caption="Alert history"
          columns={ALERT_COLUMNS}
          loadRows={getFireSmokeAlerts}
          newRows={[...liveAlerts, ...savedAlerts]}
          emptyTitle="No alerts yet"
        />
      </section>
    </>
  )
}
