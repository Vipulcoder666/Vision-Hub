import { useState } from 'react'
import LivePicture from '@/components/onvif/LivePicture'
import Button from '@/components/ui/Button'
import { addLogin, pickStream } from '@/utils/cameraStream'

// Every open camera uses CPU, so only one page of them plays at a time.
const CAMERAS_PER_PAGE = 9
const MIN_STREAM_WIDTH = 320

export default function CameraGrid({ cameras, onSelect }) {
  const [page, setPage] = useState(0)
  const pageCount = Math.ceil(cameras.length / CAMERAS_PER_PAGE)
  const first = page * CAMERAS_PER_PAGE
  const visible = cameras.slice(first, first + CAMERAS_PER_PAGE)

  return (
    <>
      <ul aria-label="Live cameras" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((camera) => (
          <li
            key={camera.id}
            className="relative min-w-0 overflow-hidden rounded-md border border-line bg-surface transition-colors hover:border-line-strong"
          >
            <LivePicture
              name={camera.name}
              url={addLogin(pickStream(camera.streams, MIN_STREAM_WIDTH).url, camera.login)}
              isSmall
            />
            {/* The ::after layer makes the whole tile clickable while keeping one real button. */}
            <button
              type="button"
              onClick={() => onSelect(camera)}
              className="flex w-full items-baseline justify-between gap-3 px-3 py-2.5 text-left text-sm outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
            >
              <span className="truncate font-medium">{camera.name}</span>
              <span className="shrink-0 text-xs text-subtle">{camera.ipAddress}</span>
            </button>
          </li>
        ))}
      </ul>

      {pageCount > 1 && (
        <nav aria-label="Camera pages" className="mt-4 flex items-center justify-end gap-3">
          <p role="status" className="text-sm text-muted">
            {first + 1} to {first + visible.length} of {cameras.length}
          </p>
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button
            variant="secondary"
            disabled={page === pageCount - 1}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      )}
    </>
  )
}
