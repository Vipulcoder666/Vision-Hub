import StatusBadge from '@/components/ui/StatusBadge'
import { PLANNED_PROJECTS } from '@/constants/projects'

/** Dashed and without links, so work in progress never looks like a finished project. */
export default function PlannedProjects() {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {PLANNED_PROJECTS.map(({ name, description, icon: Icon }) => (
        <li
          key={name}
          className="flex flex-col rounded-md border border-dashed border-line-strong p-5"
        >
          <Icon aria-hidden="true" className="size-5 text-muted" strokeWidth={1.5} />
          <h3 className="mt-4 font-medium">{name}</h3>
          <p className="mt-1 mb-5 text-sm text-muted">{description}</p>
          <div className="mt-auto">
            <StatusBadge tone="warning">In progress</StatusBadge>
          </div>
        </li>
      ))}
    </ul>
  )
}
