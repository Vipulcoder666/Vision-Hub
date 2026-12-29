import { Inbox } from 'lucide-react'
import EmptyState from '@/components/ui/EmptyState'
import { getProject } from '@/constants/projects'
import { formatRelativeTime } from '@/utils/format'

export default function ActivityTimeline({ events }) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No activity yet"
        description="Detection sessions and alerts are listed here."
      />
    )
  }

  return (
    <ol className="divide-y divide-line">
      {events.map((event) => {
        const project = getProject(event.projectSlug)
        const Icon = project.icon

        return (
          <li key={event.id} className="flex items-start gap-4 px-5 py-3.5">
            <Icon
              aria-hidden="true"
              className={`mt-0.5 size-4 shrink-0 ${event.isAlert ? 'text-danger' : 'text-subtle'}`}
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm wrap-anywhere">
                {event.isAlert && <span className="font-medium text-danger">Alert: </span>}
                {event.message}
              </p>
              <p className="mt-0.5 text-xs text-subtle">{project.name}</p>
            </div>
            <time dateTime={event.occurredAt} className="shrink-0 text-xs text-muted">
              {formatRelativeTime(event.occurredAt)}
            </time>
          </li>
        )
      })}
    </ol>
  )
}
