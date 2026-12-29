import { Cctv } from 'lucide-react'
import { useState } from 'react'
import HistoryTable from '@/components/detection/HistoryTable'
import CameraDetailsModal from '@/components/onvif/CameraDetailsModal'
import DiscoveryPanel from '@/components/onvif/DiscoveryPanel'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import StatCard from '@/components/ui/StatCard'
import StatGrid from '@/components/ui/StatGrid'
import StatusBadge from '@/components/ui/StatusBadge'
import { CAMERA_STATUS } from '@/constants/cameraStatus'
import { DURATION_COLUMN, STARTED_COLUMN } from '@/constants/historyColumns'
import { getProject } from '@/constants/projects'
import { useCameraDiscovery } from '@/hooks/useCameraDiscovery'
import { getScanHistory } from '@/services/onvifService'

const project = getProject('onvif-discovery')

const CAMERA_COLUMNS = [
  { key: 'name', header: 'Device name' },
  { key: 'ipAddress', header: 'IP address' },
  { key: 'manufacturer', header: 'Manufacturer' },
  { key: 'model', header: 'Model' },
  {
    key: 'status',
    header: 'Status',
    render: ({ status }) => (
      <StatusBadge tone={CAMERA_STATUS[status].tone}>{CAMERA_STATUS[status].label}</StatusBadge>
    ),
  },
]

const SCAN_COLUMNS = [
  STARTED_COLUMN,
  {
    key: 'isComplete',
    header: 'Result',
    render: ({ isComplete }) => (isComplete ? 'Completed' : 'Stopped early'),
  },
  DURATION_COLUMN,
  { key: 'camerasFound', header: 'Cameras', align: 'right' },
]

export default function OnvifDiscoveryPage() {
  const [selectedCamera, setSelectedCamera] = useState(null)
  const [finishedScans, setFinishedScans] = useState([])
  const discovery = useCameraDiscovery({
    onFinish: (scan) => setFinishedScans((scans) => [scan, ...scans]),
  })
  const { status, cameras } = discovery

  const countByStatus = (cameraStatus) =>
    cameras.filter((camera) => camera.status === cameraStatus).length

  const columns = [
    ...CAMERA_COLUMNS,
    {
      key: 'details',
      header: <span className="sr-only">Action</span>,
      align: 'right',
      render: (camera) => (
        <button
          type="button"
          onClick={() => setSelectedCamera(camera)}
          className="-mx-2 -my-1.5 rounded px-2 py-1.5 font-medium text-accent transition-colors hover:bg-raised hover:text-accent-hover"
        >
          Details<span className="sr-only"> for {camera.name}</span>
        </button>
      ),
    },
  ]

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8">
        <DiscoveryPanel discovery={discovery} />
      </div>

      <section aria-labelledby="cameras-heading" className="mt-10">
        <SectionHeading id="cameras-heading" title="Discovered cameras" note="Demo data" />
        <StatGrid columns={4}>
          <StatCard label="Found" value={cameras.length} />
          <StatCard label="Available" value={countByStatus('available')} />
          <StatCard label="Login required" value={countByStatus('loginRequired')} />
          <StatCard label="Unreachable" value={countByStatus('unreachable')} />
        </StatGrid>
        <div className="mt-4 rounded-md border border-line bg-surface">
          <DataTable
            caption="Discovered cameras"
            columns={columns}
            rows={cameras}
            emptyState={
              <EmptyState
                icon={Cctv}
                title={status === 'scanning' ? 'Searching for cameras' : 'No cameras yet'}
                description={
                  status === 'scanning'
                    ? 'Cameras appear here as they are found.'
                    : 'Start discovery to list the sample cameras.'
                }
              />
            }
          />
        </div>
      </section>

      <section aria-labelledby="scans-heading" className="mt-10">
        <SectionHeading
          id="scans-heading"
          title="Scan history"
          note="Demo data. New scans are cleared when you leave this page."
        />
        <HistoryTable
          caption="Scan history"
          columns={SCAN_COLUMNS}
          loadRows={getScanHistory}
          newRows={finishedScans}
          emptyTitle="No scans yet"
        />
      </section>

      {selectedCamera && (
        <CameraDetailsModal camera={selectedCamera} onClose={() => setSelectedCamera(null)} />
      )}
    </>
  )
}
