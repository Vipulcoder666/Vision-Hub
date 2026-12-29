import { mockCameras, mockScans } from '@/mocks/onvif'
import { mockResponse } from '@/services/mockResponse'
import { getHoursAgo } from '@/utils/date'

const CAMERA_INTERVAL_MS = 800

export function getScanHistory() {
  return mockResponse(
    mockScans.map(({ hoursAgo, ...scan }) => ({ ...scan, startedAt: getHoursAgo(hoursAgo) })),
  )
}

/**
 * Reports mock cameras one at a time and never touches the network. The real scan has to run in a
 * Python service on the user's LAN, because browsers cannot send ONVIF discovery requests.
 * Returns a function that cancels the scan.
 */
export function discoverCameras({ onCamera, onComplete }) {
  let cameraIndex = 0

  const timer = setInterval(() => {
    if (cameraIndex < mockCameras.length) {
      onCamera(mockCameras[cameraIndex])
      cameraIndex += 1
      return
    }
    clearInterval(timer)
    onComplete()
  }, CAMERA_INTERVAL_MS)

  return () => clearInterval(timer)
}
