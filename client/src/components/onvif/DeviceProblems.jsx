import { TriangleAlert } from 'lucide-react'

const REASONS = {
  loginRequired: 'The ID or password is wrong for this camera. Enter its login and start again.',
  unreachable: 'The camera was found, but did not answer. Check it and start again.',
  available: 'The login works, but the camera did not share any stream.',
}

/** Devices that were found but gave no RTSP address, with what to do about it. */
export default function DeviceProblems({ devices }) {
  const problems = devices.filter((device) => device.cameras.length === 0)
  if (problems.length === 0) return null

  return (
    <ul
      aria-label="Cameras that need attention"
      className="mt-4 divide-y divide-line rounded-md border border-line bg-surface"
    >
      {problems.map((device) => (
        <li key={device.id} className="flex items-start gap-3 px-5 py-3.5 text-sm">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
          <div className="min-w-0">
            <p className="wrap-anywhere">
              <span className="font-medium">{device.name}</span>
              {device.name !== device.ipAddress && (
                <span className="text-subtle"> {device.ipAddress}</span>
              )}
            </p>
            <p className="mt-0.5 text-muted">{REASONS[device.status]}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
