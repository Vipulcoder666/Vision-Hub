import { Cctv, Video } from 'lucide-react'
import { useEffect, useRef } from 'react'
import EmptyState from '@/components/ui/EmptyState'

export default function VideoPreview({ source, isRunning, onEnded, onPlaybackError }) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (source?.type === 'webcam') videoRef.current.srcObject = source.stream
  }, [source])

  useEffect(() => {
    if (source?.type !== 'upload') return
    // A failed play() also fires the video's error event, which is handled below.
    if (isRunning) videoRef.current.play().catch(() => {})
    else videoRef.current.pause()
  }, [source, isRunning])

  if (!source) {
    return (
      <PreviewMessage
        icon={Video}
        title="No video source"
        description="Turn on a camera or choose a video to see it here."
      />
    )
  }

  if (source.type === 'cctv') {
    return (
      <PreviewMessage
        icon={Cctv}
        title={`${source.label} is not connected`}
        description="Browsers cannot play RTSP directly. This camera will be available once the detection service is connected."
      />
    )
  }

  return (
    <video
      ref={videoRef}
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
