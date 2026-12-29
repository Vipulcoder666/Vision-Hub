import StatusBadge from '@/components/ui/StatusBadge'

export default function ProjectHeader({ project, action }) {
  return (
    <header>
      <title>{`${project.name} | VisionHub`}</title>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
        <StatusBadge tone={project.status.tone}>{project.status.label}</StatusBadge>
        {action && <div className="sm:ml-auto">{action}</div>}
      </div>
      <p className="mt-1.5 text-muted">{project.description}</p>
    </header>
  )
}
