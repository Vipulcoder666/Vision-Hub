import { Cctv, LayoutGrid, Square } from 'lucide-react'
import CameraGrid from '@/components/onvif/CameraGrid'
import LivePicture from '@/components/onvif/LivePicture'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import { addLogin, getStreamDetails, getStreamName, pickStream } from '@/utils/cameraStream'

const SINGLE_STREAM_WIDTH = 1280

/** `view` is null, `{ type: 'all' }` or `{ type: 'one', camera, stream }`. */
export default function LiveView({ cameras, view, onChange }) {
  const showCamera = (camera) =>
    onChange({ type: 'one', camera, stream: pickStream(camera.streams, SINGLE_STREAM_WIDTH) })

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {view?.type !== 'all' && (
          <Button
            variant={view ? 'secondary' : 'primary'}
            onClick={() => onChange({ type: 'all' })}
          >
            <LayoutGrid aria-hidden="true" className="size-4" />
            View all cameras
          </Button>
        )}
        {view && (
          <Button variant="secondary" onClick={() => onChange(null)}>
            <Square aria-hidden="true" className="size-3.5 fill-current" />
            Stop viewing
          </Button>
        )}
      </div>

      {!view && (
        <div className="rounded-md border border-line bg-surface">
          <EmptyState
            icon={Cctv}
            title="No camera is open"
            description="View all cameras together, or choose View next to one address below."
          />
        </div>
      )}
      {view?.type === 'all' && <CameraGrid cameras={cameras} onSelect={showCamera} />}
      {view?.type === 'one' && <SingleCamera {...view} />}
    </>
  )
}

function SingleCamera({ camera, stream }) {
  return (
    <figure className="overflow-hidden rounded-md border border-line bg-surface">
      <LivePicture key={stream.url} name={camera.name} url={addLogin(stream.url, camera.login)} />
      <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-sm">
        <span className="font-medium">{camera.name}</span>
        <span className="text-muted">
          {getStreamName(camera.streams, stream)}, {getStreamDetails(stream)}
        </span>
      </figcaption>
    </figure>
  )
}
