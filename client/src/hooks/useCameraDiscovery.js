import { useEffect, useRef, useState } from 'react'
import { discoverCameras } from '@/services/onvifService'

/** `onFinish` receives a summary when a scan completes or is stopped. */
export function useCameraDiscovery({ onFinish } = {}) {
  const [status, setStatus] = useState('idle')
  const [cameras, setCameras] = useState([])
  const scanRef = useRef(null)

  useEffect(
    () => () => {
      scanRef.current?.cancel()
      scanRef.current = null
    },
    [],
  )

  function finish(isComplete) {
    const scan = scanRef.current
    if (!scan) return

    scan.cancel()
    scanRef.current = null
    setStatus('finished')
    onFinish?.({
      id: crypto.randomUUID(),
      startedAt: scan.startedAt.toISOString(),
      durationSeconds: Math.round((Date.now() - scan.startedAt) / 1000),
      camerasFound: scan.camerasFound,
      isComplete,
    })
  }

  function start() {
    if (scanRef.current) return

    const scan = { startedAt: new Date(), camerasFound: 0 }
    scan.cancel = discoverCameras({
      onCamera: (camera) => {
        scan.camerasFound += 1
        setCameras((found) => [...found, camera])
      },
      onComplete: () => finish(true),
    })

    scanRef.current = scan
    setCameras([])
    setStatus('scanning')
  }

  return { status, cameras, start, stop: () => finish(false) }
}
