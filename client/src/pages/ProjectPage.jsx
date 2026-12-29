import { useParams } from 'react-router-dom'
import EmptyState from '@/components/ui/EmptyState'
import StatusBadge from '@/components/ui/StatusBadge'
import { getProject } from '@/constants/projects'
import NotFoundPage from '@/pages/NotFoundPage'

export default function ProjectPage() {
  const { slug } = useParams()
  const project = getProject(slug)

  if (!project) return <NotFoundPage />

  return (
    <>
      <title>{`${project.name} | VisionHub`}</title>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
        <StatusBadge tone={project.status.tone}>{project.status.label}</StatusBadge>
      </div>
      <p className="mt-1.5 text-muted">{project.description}</p>

      <div className="mt-8 rounded-md border border-line bg-surface">
        <EmptyState
          icon={project.icon}
          title="This workspace is not ready yet"
          description="Its controls and results will appear here once the page is built."
        />
      </div>
    </>
  )
}
