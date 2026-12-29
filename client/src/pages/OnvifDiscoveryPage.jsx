import { Cctv } from 'lucide-react'
import { useRef, useState } from 'react'
import DeviceProblems from '@/components/onvif/DeviceProblems'
import LiveView from '@/components/onvif/LiveView'
import ScanForm from '@/components/onvif/ScanForm'
import StreamTable from '@/components/onvif/StreamTable'
import EmptyState from '@/components/ui/EmptyState'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { getProject } from '@/constants/projects'
import { useCameraDiscovery } from '@/hooks/useCameraDiscovery'
import { listCameras } from '@/utils/cameraStream'

const project = getProject('onvif-discovery')

export default function OnvifDiscoveryPage() {
  const discovery = useCameraDiscovery()
  const [view, setView] = useState(null)
  const liveHeadingRef = useRef(null)
  const { status, devices } = discovery
  const cameras = listCameras(devices)

  function showStream(camera, stream) {
    setView({ type: 'one', camera, stream })
    // The picture is above the table, so bring it into view.
    liveHeadingRef.current.focus()
  }

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8">
        <ScanForm discovery={discovery} />
        <DeviceProblems devices={devices} />
      </div>

      {devices.length === 0 && (
        <div className="mt-4 rounded-md border border-line bg-surface">
          {status === 'finished' ? (
            <EmptyState
              role="status"
              icon={Cctv}
              title="No ONVIF cameras found"
              description="Check that you are on the cameras' network and that ONVIF is turned on in their settings. You can also enter the IP address of one camera."
            />
          ) : (
            <EmptyState
              icon={Cctv}
              title="No cameras yet"
              description="Start ONVIF to get the RTSP address of every camera on your network."
            />
          )}
        </div>
      )}

      {cameras.length > 0 && (
        <>
          <section aria-labelledby="live-heading" className="mt-10">
            <div ref={liveHeadingRef} tabIndex={-1} className="scroll-mt-20 outline-none">
              <SectionHeading
                id="live-heading"
                title="Live view"
                note={`${cameras.length} ${cameras.length === 1 ? 'camera' : 'cameras'} found`}
              />
            </div>
            <LiveView cameras={cameras} view={view} onChange={setView} />
          </section>

          <section aria-labelledby="streams-heading" className="mt-10">
            <SectionHeading
              id="streams-heading"
              title="RTSP addresses"
              note="Copy includes the camera's ID and password"
            />
            <div className="rounded-md border border-line bg-surface">
              <StreamTable cameras={cameras} onView={showStream} />
            </div>
          </section>
        </>
      )}
    </>
  )
}
