const TONE_CLASSES = {
  default: 'text-ink',
  success: 'text-success',
  danger: 'text-danger',
}

export default function StatCard({ label, value, note, tone = 'default' }) {
  return (
    <div className="bg-surface px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`mt-1 font-mono text-2xl font-medium tabular-nums ${TONE_CLASSES[tone]}`}>
        {value}
      </dd>
      {note && <dd className="mt-1 text-xs text-subtle">{note}</dd>}
    </div>
  )
}
