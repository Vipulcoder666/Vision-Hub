import Modal from '@/components/ui/Modal'
import StatusBadge from '@/components/ui/StatusBadge'
import { CAMERA_STATUS } from '@/constants/cameraStatus'

const STATUS_HELP = {
  available: 'The camera answered and shared its details.',
  loginRequired: 'The camera answered, but needs a username and password to share all details.',
  unreachable: 'The camera was announced on the network but did not answer.',
}

export default function CameraDetailsModal({ camera, onClose }) {
  const { label, tone } = CAMERA_STATUS[camera.status]
  const details = [
    ['IP address', camera.ipAddress],
    ['ONVIF address', `http://${camera.ipAddress}:${camera.port}/onvif/device_service`],
    ['MAC address', camera.macAddress],
    ['Manufacturer', camera.manufacturer],
    ['Model', camera.model],
    ['Firmware', camera.firmware ?? 'Not shared'],
    ['Resolution', camera.resolution ?? 'Not shared'],
  ]

  return (
    <Modal title={camera.name} onClose={onClose}>
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <p className="mt-2 text-sm text-muted">{STATUS_HELP[camera.status]}</p>
      <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
        {details.map(([term, value]) => (
          <div key={term} className="grid gap-x-4 py-2.5 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <dt className="text-muted">{term}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-subtle">Demo camera. This device does not exist.</p>
    </Modal>
  )
}
