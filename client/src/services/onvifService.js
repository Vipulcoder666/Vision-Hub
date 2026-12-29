import { openDetectionSocket, requestJson } from '@/services/aiService'

/**
 * Searches the local network, or only checks `address`. Resolves to devices:
 * `{ id, ipAddress, name, manufacturer, model, status, cameras: [{ id, name, streams }] }`.
 */
export const scanForCameras = ({ username, password, address }, signal) =>
  requestJson('/cameras/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, address }),
    signal,
  })

/** Shows a camera without detection. Returns a function that closes it. */
export const openLiveView = ({ url, isSmall }, { mediaRef, onFrame, onStatus, onError }) =>
  openDetectionSocket('live', {
    source: { type: 'cctv', url, isSmall },
    mediaRef,
    onFrame,
    onStatus,
    onError,
  })
