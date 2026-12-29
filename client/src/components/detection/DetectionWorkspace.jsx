import CameraSourceSelector from '@/components/detection/CameraSourceSelector'
import DetectionControls from '@/components/detection/DetectionControls'
import VideoPreview from '@/components/detection/VideoPreview'

function getHint({ isRunning, source }) {
  if (isRunning) return 'Video is processed on this computer.'
  if (!source) return 'Choose a video source to begin.'
  return `Ready: ${source.label}`
}

/**
 * `session` comes from useDetectionSession. `taskName` completes the button labels, as in
 * "Start detection". `minStreamWidth` chooses between the streams of an ONVIF camera.
 */
export default function DetectionWorkspace({
  taskName = 'detection',
  minStreamWidth = 640,
  videoSource,
  session,
  onStart,
  onStop,
}) {
  const { source } = videoSource
  const { isRunning, error, mediaRef } = session

  function handlePlaybackError() {
    onStop()
    videoSource.clear('This browser cannot play that video. Try an MP4 or WebM file.')
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <CameraSourceSelector
        videoSource={videoSource}
        minStreamWidth={minStreamWidth}
        disabled={isRunning}
      />
      <section
        aria-label="Workspace"
        className="overflow-hidden rounded-md border border-line bg-surface"
      >
        <VideoPreview
          mediaRef={mediaRef}
          source={source}
          session={session}
          onEnded={onStop}
          onPlaybackError={handlePlaybackError}
        />
        <DetectionControls
          taskName={taskName}
          isRunning={isRunning}
          canStart={Boolean(source)}
          hint={getHint({ isRunning, source })}
          onStart={onStart}
          onStop={onStop}
        />
        {error && !isRunning && (
          <p role="alert" className="border-t border-line px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
      </section>
    </div>
  )
}
