import CameraSourceSelector from '@/components/detection/CameraSourceSelector'
import DetectionControls from '@/components/detection/DetectionControls'
import VideoPreview from '@/components/detection/VideoPreview'

function getHint({ isDemo, canStart, isRunning, source }) {
  if (isRunning) {
    return isDemo
      ? 'Demo results are playing. They are not calculated from this video.'
      : 'Video is processed by your detection service.'
  }
  if (!source) return 'Choose a video source to begin.'
  if (canStart) return `Ready: ${source.label}`
  return isDemo
    ? 'CCTV is not available in demo mode. Use a webcam or video to try it.'
    : 'This is a sample camera. Enter the RTSP address of a real one to start.'
}

/**
 * `session` comes from useDetectionSession. `isDemo` marks projects that still replay mock results.
 * `taskName` completes the button labels, as in "Start detection".
 */
export default function DetectionWorkspace({
  taskName = 'detection',
  isDemo = false,
  videoSource,
  session,
  onStart,
  onStop,
}) {
  const { source } = videoSource
  const { isRunning, error, mediaRef } = session
  const canStart = Boolean(source) && (source.type !== 'cctv' || (!isDemo && Boolean(source.url)))

  function handlePlaybackError() {
    onStop()
    videoSource.clear('This browser cannot play that video. Try an MP4 or WebM file.')
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <CameraSourceSelector videoSource={videoSource} disabled={isRunning} />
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
          canStart={canStart}
          hint={getHint({ isDemo, canStart, isRunning, source })}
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
