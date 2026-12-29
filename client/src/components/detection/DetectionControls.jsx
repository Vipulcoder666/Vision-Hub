import { Play, Square } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function DetectionControls({
  taskName,
  isRunning,
  canStart,
  hint,
  onStart,
  onStop,
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line p-4">
      {isRunning ? (
        <Button variant="secondary" onClick={onStop}>
          <Square aria-hidden="true" className="size-3.5 fill-current" />
          Stop {taskName}
        </Button>
      ) : (
        <Button disabled={!canStart} onClick={onStart}>
          <Play aria-hidden="true" className="size-3.5 fill-current" />
          Start {taskName}
        </Button>
      )}
      <p role="status" className="min-w-0 flex-1 basis-52 text-sm text-muted">
        {hint}
      </p>
    </div>
  )
}
