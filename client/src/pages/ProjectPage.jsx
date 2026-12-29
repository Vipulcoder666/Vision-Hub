import { useParams } from 'react-router-dom'
import EmptyState from '@/components/ui/EmptyState'
import ProjectHeader from '@/components/ui/ProjectHeader'
import { getProject } from '@/constants/projects'
import NotFoundPage from '@/pages/NotFoundPage'

export default function ProjectPage() {
  const { slug } = useParams()
  const project = getProject(slug)

  if (!project) return <NotFoundPage />

  return (
    <>
      <ProjectHeader project={project} />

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
