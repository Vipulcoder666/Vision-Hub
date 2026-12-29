import Button from '@/components/ui/Button'
import { useLiveView } from '@/hooks/useLiveView'

const STATUS_TEXT = {
  connecting: 'Connecting',
  reconnecting: 'Connection lost. Trying again',
}

export default function LivePicture({ name, url, isSmall = false }) {
  const { status, error, canvasRef, retry } = useLiveView({ url, isSmall })

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Live picture from ${name}`}
        className="aspect-video w-full bg-canvas object-contain"
      />
      {status !== 'live' && (
        <div
          role="status"
          className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-canvas/85 p-4 text-center text-sm text-muted"
        >
          {error ? (
            <>
              <p className={isSmall ? 'line-clamp-3 text-xs' : 'max-w-md'}>{error}</p>
              <Button variant="secondary" className="relative z-1" onClick={retry}>
                Try again
              </Button>
            </>
          ) : (
            STATUS_TEXT[status]
          )}
        </div>
      )}
    </div>
  )
}
