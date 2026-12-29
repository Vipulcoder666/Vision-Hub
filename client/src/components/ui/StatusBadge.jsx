const TONE_CLASSES = {
  neutral: 'bg-subtle',
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

export default function StatusBadge({ tone = 'neutral', children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-line px-2 py-0.5 text-xs whitespace-nowrap text-muted">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${TONE_CLASSES[tone]}`} />
      {children}
    </span>
  )
}
