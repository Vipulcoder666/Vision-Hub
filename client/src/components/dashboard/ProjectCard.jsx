import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusBadge from '@/components/ui/StatusBadge'
import { getProjectPath } from '@/constants/projects'

export default function ProjectCard({ project }) {
  const { slug, number, name, description, icon: Icon, status } = project

  return (
    <article className="group relative flex h-full flex-col rounded-md border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-raised">
      <div className="flex items-start justify-between">
        <span className="relative grid size-11 place-items-center">
          <span
            aria-hidden="true"
            className="corner-frame absolute inset-0 text-line-strong transition duration-200 group-focus-within:scale-90 group-focus-within:text-accent group-hover:scale-90 group-hover:text-accent"
          />
          <Icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </span>
        <span className="font-mono text-sm text-subtle">{number}</span>
      </div>

      <h3 className="mt-5 font-medium">{name}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {/* The ::after layer makes the whole card clickable while keeping one real link. */}
        <Link
          to={getProjectPath(slug)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
        >
          Open project
          <span className="sr-only">: {name}</span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </article>
  )
}
