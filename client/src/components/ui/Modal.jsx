import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef } from 'react'

/** Render it to open it. `onClose` runs for the button, Escape and clicks outside. */
export default function Modal({ title, onClose, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    // Layout cleanup runs before removal, so the browser can return focus to the opening button.
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto w-full max-w-lg rounded-md border border-line-strong bg-surface text-ink transition-opacity duration-150 backdrop:bg-canvas/75 starting:open:opacity-0 max-sm:max-w-[calc(100vw-2rem)]"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
        <h2 id={titleId} className="font-medium">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-9 shrink-0 place-items-center rounded text-muted transition-colors hover:bg-raised hover:text-ink"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
