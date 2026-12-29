import CameraSourceSelector from '@/components/detection/CameraSourceSelector'
import DetectionControls from '@/components/detection/DetectionControls'
import VideoPreview from '@/components/detection/VideoPreview'

function getHint(isRunning, source) {
  if (isRunning) return 'Demo results are playing. They are not calculated from this video.'
  if (!source) return 'Choose a video source to begin.'
  if (source.type === 'cctv') {
    return 'CCTV needs the detection service. Use a webcam or video to try the demo.'
  }
  return `Ready: ${source.label}`
}

/** `taskName` completes the button labels, as in "Start detection". */
export default function DetectionWorkspace({
  taskName = 'detection',
  videoSource,
  isRunning,
  onStart,
  onStop,
}) {
  const { source } = videoSource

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
          source={source}
          isRunning={isRunning}
          onEnded={onStop}
          onPlaybackError={handlePlaybackError}
        />
        <DetectionControls
          taskName={taskName}
          isRunning={isRunning}
          canStart={Boolean(source) && source.type !== 'cctv'}
          hint={getHint(isRunning, source)}
          onStart={onStart}
          onStop={onStop}
        />
      </section>
    </div>
  )
}
