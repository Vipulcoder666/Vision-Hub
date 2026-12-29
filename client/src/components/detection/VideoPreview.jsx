import { Cctv, Video } from 'lucide-react'
import { useEffect } from 'react'
import DetectionOverlay from '@/components/detection/DetectionOverlay'
import EmptyState from '@/components/ui/EmptyState'

const CAMERA_STATUS_TEXT = {
  connecting: 'Connecting to the camera',
  reconnecting: 'Connection lost. Trying again',
}

export default function VideoPreview({ mediaRef, source, session, onEnded, onPlaybackError }) {
  const { isRunning, status, result } = session

  useEffect(() => {
    if (source?.type === 'webcam') mediaRef.current.srcObject = source.stream
  }, [source, mediaRef])

  useEffect(() => {
    if (source?.type !== 'upload') return
    // A failed play() also fires the video's error event, which is handled below.
    if (isRunning) mediaRef.current.play().catch(() => {})
    else mediaRef.current.pause()
  }, [source, isRunning, mediaRef])

  if (!source) {
    return (
      <PreviewMessage
        icon={Video}
        title="No video source"
        description="Turn on a camera or choose a video to see it here."
      />
    )
  }

  const overlay = isRunning && result?.boxes && <DetectionOverlay result={result} />

  if (source.type === 'cctv') {
    if (!isRunning) {
      return (
        <PreviewMessage
          icon={Cctv}
          title={`${source.label} is not connected`}
          description="The camera picture appears here while detection is running."
        />
      )
    }
    return (
      <div className="relative">
        <canvas
          ref={mediaRef}
          role="img"
          aria-label={`Live picture from ${source.label}`}
          className="aspect-video w-full bg-canvas object-contain"
        />
        {overlay}
        {CAMERA_STATUS_TEXT[status] && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center bg-canvas/75 text-sm text-muted"
          >
            {CAMERA_STATUS_TEXT[status]}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="relative">
      <video
        ref={mediaRef}
        key={source.url ?? source.stream.id}
        src={source.url}
        aria-label={`Preview of ${source.label}`}
        autoPlay={source.type === 'webcam'}
        controls={source.type === 'upload' && !isRunning}
        muted
        playsInline
        onEnded={onEnded}
        onError={onPlaybackError}
        className="aspect-video w-full bg-canvas object-contain"
      />
      {overlay}
    </div>
  )
}

function PreviewMessage(props) {
  return (
    <div className="grid min-h-64 place-items-center bg-canvas p-5 sm:aspect-video sm:min-h-0">
      <div className="corner-frame text-line-strong [--corner:20px]">
        <div className="text-ink">
          <EmptyState {...props} />
        </div>
      </div>
    </div>
  )
}
