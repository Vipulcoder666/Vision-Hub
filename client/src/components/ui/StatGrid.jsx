const COLUMN_CLASSES = {
  3: 'sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
}

export default function StatGrid({ columns, children }) {
  return (
    <dl
      className={`grid gap-px overflow-hidden rounded-md border border-line bg-line ${COLUMN_CLASSES[columns]}`}
    >
      {children}
    </dl>
  )
}
