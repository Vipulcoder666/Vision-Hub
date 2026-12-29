export default function LoadingState({ label }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 px-6 py-12 text-sm text-muted">
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-line-strong border-t-accent"
      />
      {label}
    </div>
  )
}
