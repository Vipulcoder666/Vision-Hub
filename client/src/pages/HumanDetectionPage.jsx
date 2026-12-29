import { useState } from 'react'
import CameraSourceSelector from '@/components/detection/CameraSourceSelector'
import DetectionControls from '@/components/detection/DetectionControls'
import HumanDetectionHistory from '@/components/detection/HumanDetectionHistory'
import HumanDetectionStats from '@/components/detection/HumanDetectionStats'
import VideoPreview from '@/components/detection/VideoPreview'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { getProject } from '@/constants/projects'
import { useDetectionSession } from '@/hooks/useDetectionSession'
import { useVideoSource } from '@/hooks/useVideoSource'
import { subscribeToHumanDetection } from '@/services/humanDetectionService'

const project = getProject('human-detection')

function getControlsHint(isRunning, source) {
  if (isRunning) return 'Demo results are playing. They are not calculated from this video.'
  if (!source) return 'Choose a video source to begin.'
  if (source.type === 'cctv') return 'CCTV detection needs the detection service.'
  return `Ready: ${source.label}`
}

export default function HumanDetectionPage() {
  const [finishedSessions, setFinishedSessions] = useState([])
  const { isRunning, result, start, stop } = useDetectionSession(subscribeToHumanDetection)
  const videoSource = useVideoSource({ onDisconnect: stopDetection })
  const { source } = videoSource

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

  function handlePlaybackError() {
    stopDetection()
    videoSource.clear('This browser cannot play that video. Try an MP4 or WebM file.')
  }

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8 grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <CameraSourceSelector videoSource={videoSource} disabled={isRunning} />
        <section
          aria-label="Workspace"
          className="overflow-hidden rounded-md border border-line bg-surface"
        >
          <VideoPreview
            source={source}
            isRunning={isRunning}
            onEnded={stopDetection}
            onPlaybackError={handlePlaybackError}
          />
          <DetectionControls
            isRunning={isRunning}
            canStart={Boolean(source) && source.type !== 'cctv'}
            hint={getControlsHint(isRunning, source)}
            onStart={() => start(source.label)}
            onStop={stopDetection}
          />
        </section>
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
        <div className="rounded-md border border-line bg-surface">
          <HumanDetectionHistory newSessions={finishedSessions} />
        </div>
      </section>
    </>
  )
}
