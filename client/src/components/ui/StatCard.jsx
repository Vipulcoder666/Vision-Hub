export default function StatCard({ label, value, note }) {
  return (
    <div className="bg-surface px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-mono text-2xl font-medium tabular-nums">{value}</dd>
      {note && <dd className="mt-1 text-xs text-subtle">{note}</dd>}
    </div>
  )
}
