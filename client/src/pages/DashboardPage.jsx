import OverviewStats from '@/components/dashboard/OverviewStats'
import PlannedProjects from '@/components/dashboard/PlannedProjects'
import ProjectGrid from '@/components/dashboard/ProjectGrid'
import ActivityTimeline from '@/components/ui/ActivityTimeline'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import SectionHeading from '@/components/ui/SectionHeading'
import { useAsyncData } from '@/hooks/useAsyncData'
import { getDashboardOverview } from '@/services/dashboardService'

export default function DashboardPage() {
  const { status, data: overview, retry } = useAsyncData(getDashboardOverview)

  return (
    <>
      <title>Dashboard | VisionHub</title>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome to VisionHub</h1>
      <p className="mt-1.5 text-muted">Choose a project to open its workspace.</p>

      <section aria-label="Overview" className="mt-8 min-h-27">
        {status === 'loading' && <LoadingState label="Loading overview" />}
        {status === 'error' && <ErrorState title="Could not load the overview" onRetry={retry} />}
        {status === 'success' && (
          <OverviewStats
            activeSessions={overview.activeSessions}
            totalDetections={overview.totalDetections}
          />
        )}
      </section>

      <section aria-labelledby="projects-heading" className="mt-10">
        <SectionHeading id="projects-heading" title="Projects" />
        <ProjectGrid />
      </section>

      <section aria-labelledby="planned-heading" className="mt-10">
        <SectionHeading id="planned-heading" title="Coming next" note="Working on it, live soon" />
        <PlannedProjects />
      </section>

      {status === 'success' && (
        <section aria-labelledby="activity-heading" className="mt-10">
          <SectionHeading id="activity-heading" title="Recent activity" />
          <div className="rounded-md border border-line bg-surface">
            <ActivityTimeline events={overview.activity} />
          </div>
        </section>
      )}
    </>
  )
}
