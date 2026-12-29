import { captureFrame } from '@/utils/videoFrame'

const SERVICE_URL = import.meta.env.VITE_AI_SERVICE_URL ?? 'http://127.0.0.1:8000'
const SOCKET_URL = SERVICE_URL.replace(/^http/, 'ws')
const FRAME_RETRY_MS = 200

const OFFLINE_MESSAGE =
  'The AI service is not running. Start it from the ai-services folder with: python -m app'

export const getServiceUrl = (path) => `${SERVICE_URL}${path}`

/** The message is ready to show. `rejected` lists photos that could not be used. */
export class ServiceError extends Error {
  constructor(message, rejected = []) {
    super(message)
    this.rejected = rejected
  }
}

export async function requestJson(path, options) {
  let response
  try {
    response = await fetch(getServiceUrl(path), options)
  } catch {
    // Also reached when the caller cancels the request, and then the message is not shown.
    throw new ServiceError(OFFLINE_MESSAGE)
  }
  if (response.status === 204) return null

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ServiceError(
      body?.detail?.message ?? 'The AI service could not complete this request.',
      body?.detail?.rejected,
    )
  }
  return body
}

export async function isAiServiceOnline() {
  try {
    const response = await fetch(getServiceUrl('/health'), { signal: AbortSignal.timeout(3000) })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Runs a detection session on the Python service. Returns a function that ends it.
 *
 * Webcam and video file frames are sent from the page, one at a time: the next frame waits for the
 * last result, so a slow computer never builds up a queue. For CCTV the service reads the camera
 * and sends pictures back through `onFrame`.
 */
export function openDetectionSocket(
  projectSlug,
  { source, mediaRef, onStatus, onResult, onFrame, onError },
) {
  const socket = new WebSocket(`${SOCKET_URL}/ws/${projectSlug}`)
  let isConnected = false
  let isClosed = false
  let frameIntervalMs = 0
  let frameWidth = 0
  let frameSentAt = 0
  let frameTimer = null

  function close() {
    isClosed = true
    clearTimeout(frameTimer)
    socket.close()
  }

  function fail(message) {
    if (isClosed) return
    close()
    onError(message)
  }

  async function sendFrame() {
    const startedAt = performance.now()
    const frame = await captureFrame(mediaRef.current, frameWidth)
    if (isClosed) return

    if (!frame) {
      frameTimer = setTimeout(sendFrame, FRAME_RETRY_MS)
      return
    }
    frameSentAt = startedAt
    socket.send(frame)
  }

  function handleMessage(message) {
    switch (message.type) {
      case 'ready':
        frameIntervalMs = message.intervalMs
        frameWidth = message.frameWidth
        onStatus('live')
        sendFrame()
        break
      case 'status':
        onStatus(message.status)
        break
      case 'result':
        onResult(message)
        if (source.type !== 'cctv') {
          const elapsed = performance.now() - frameSentAt
          frameTimer = setTimeout(sendFrame, Math.max(0, frameIntervalMs - elapsed))
        }
        break
      case 'error':
        fail(message.message)
        break
    }
  }

  socket.onopen = () => {
    isConnected = true
    socket.send(
      JSON.stringify({
        type: 'start',
        source:
          source.type === 'cctv'
            ? { type: 'cctv', label: source.label, url: source.url, isSmall: source.isSmall }
            : { type: 'browser', label: source.label, isRecording: source.type === 'upload' },
      }),
    )
  }
  socket.onmessage = ({ data }) => {
    if (isClosed) return
    if (data instanceof Blob) onFrame(data)
    else handleMessage(JSON.parse(data))
  }
  socket.onclose = () =>
    fail(
      isConnected
        ? 'The connection to the AI service was lost.'
        : OFFLINE_MESSAGE,
    )

  return close
}
