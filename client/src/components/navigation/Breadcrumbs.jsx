import { ChevronRight } from 'lucide-react'
import { Link, useMatch } from 'react-router-dom'
import { getProject, getProjectPath } from '@/constants/projects'

const SUBPAGE_NAMES = { employees: 'Employees' }

export default function Breadcrumbs() {
  const match = useMatch('/projects/:slug/*')
  const project = match && getProject(match.params.slug)
  const subpage = project && SUBPAGE_NAMES[match.params['*']]

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
      <ol className="flex items-center gap-1.5">
        {/* On phones the menu already links to the dashboard, so the project name gets the space. */}
        <li className={project ? 'max-sm:hidden' : undefined}>
          <Link
            to="/"
            className={project ? 'text-muted transition-colors hover:text-ink' : 'text-ink'}
          >
            Dashboard
          </Link>
        </li>
        {project && (
          <li className="flex min-w-0 items-center gap-1.5">
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-subtle max-sm:hidden" />
            {subpage ? (
              <Link
                to={getProjectPath(project.slug)}
                className="truncate text-muted transition-colors hover:text-ink"
              >
                {project.name}
              </Link>
            ) : (
              <span aria-current="page" className="truncate">
                {project.name}
              </span>
            )}
          </li>
        )}
        {subpage && (
          <li className="flex items-center gap-1.5">
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-subtle" />
            <span aria-current="page">{subpage}</span>
          </li>
        )}
      </ol>
    </nav>
  )
}
