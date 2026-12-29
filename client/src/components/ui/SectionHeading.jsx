export default function SectionHeading({ id, title, note }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 id={id} className="text-lg font-medium">
        {title}
      </h2>
      {note && <span className="text-xs text-subtle">{note}</span>}
    </div>
  )
}
