export default function EmptyState({ icon: Icon, title, description, action, role }) {
  return (
    <div role={role} className="flex flex-col items-center px-6 py-12 text-center">
      {Icon && <Icon aria-hidden="true" className="mb-4 size-6 text-subtle" strokeWidth={1.5} />}
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
