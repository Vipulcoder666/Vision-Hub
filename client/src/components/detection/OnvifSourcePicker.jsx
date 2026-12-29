import { Link } from 'react-router-dom'
import { useCameraDiscovery } from '@/hooks/useCameraDiscovery'
import { addLogin, listCameras, pickStream } from '@/utils/cameraStream'

/** Lists the cameras found on the ONVIF page. `minStreamWidth` is the detail the project needs. */
export default function OnvifSourcePicker({ selectedUrl, minStreamWidth, onSelect }) {
  const { devices } = useCameraDiscovery()
  const cameras = listCameras(devices).map((camera) => ({
    ...camera,
    url: addLogin(pickStream(camera.streams, minStreamWidth).url, camera.login),
  }))

  return (
    <>
      {cameras.length > 0 ? (
        <ul aria-label="Discovered cameras" className="max-h-72 space-y-1 overflow-y-auto">
          {cameras.map(({ id, name, ipAddress, url }) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={selectedUrl === url}
                onClick={() => onSelect({ label: name, url })}
                className="w-full rounded border border-transparent px-3 py-2 text-left text-sm transition-colors hover:bg-raised aria-pressed:border-line-strong aria-pressed:bg-raised"
              >
                <span className="wrap-anywhere">{name}</span>
                <span className="block text-xs text-subtle">{ipAddress}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Find your cameras first. They are then listed here.</p>
      )}
      <Link
        to="/projects/onvif-discovery"
        className="mt-3 flex h-9 items-center justify-center rounded border border-line-strong px-3.5 text-sm font-medium transition-colors hover:bg-raised"
      >
        {cameras.length > 0 ? 'Find more cameras' : 'Find cameras'}
      </Link>
    </>
  )
}
