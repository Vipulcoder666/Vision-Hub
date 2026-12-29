import ProjectCard from '@/components/dashboard/ProjectCard'
import { PROJECTS } from '@/constants/projects'

export default function ProjectGrid() {
  return (
    // Six columns let five cards fill two rows evenly: two wide, then three narrow.
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
      {PROJECTS.map((project, index) => (
        <li key={project.slug} className={index < 2 ? 'xl:col-span-3' : 'xl:col-span-2'}>
          <ProjectCard project={project} />
        </li>
      ))}
    </ul>
  )
}
