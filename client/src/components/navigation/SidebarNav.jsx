import { LayoutDashboard } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { getProjectPath, PROJECTS } from '@/constants/projects'

function SidebarLink({ to, icon: Icon, label, number, onNavigate }) {
  return (
    <NavLink
      to={to}
      end
      onClick={onNavigate}
      className={({ isActive }) =>
        `group flex h-9 items-center gap-3 rounded px-2.5 text-sm transition-colors ${
          isActive ? 'bg-raised text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink'
        }`
      }
    >
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0 group-aria-[current=page]:text-accent"
        strokeWidth={1.75}
      />
      <span className="truncate">{label}</span>
      {number && (
        <span aria-hidden="true" className="ml-auto font-mono text-xs text-subtle">
          {number}
        </span>
      )}
    </NavLink>
  )
}

export default function SidebarNav({ onNavigate }) {
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
      <SidebarLink to="/" icon={LayoutDashboard} label="Dashboard" onNavigate={onNavigate} />

      <h2 className="mt-6 mb-2 px-2.5 text-xs font-medium text-subtle">Projects</h2>
      <ul className="space-y-0.5">
        {PROJECTS.map((project) => (
          <li key={project.slug}>
            <SidebarLink
              to={getProjectPath(project.slug)}
              icon={project.icon}
              label={project.name}
              number={project.number}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}
