import { useEffect, useRef, useState } from 'react'
import { openLiveView } from '@/services/onvifService'
import { drawFrame } from '@/utils/videoFrame'

const CONNECTING = { status: 'connecting', error: null }

/** Draws a camera on the returned `canvasRef` for as long as the component is shown. */
export function useLiveView({ url, isSmall }) {
  const canvasRef = useRef(null)
  const [state, setState] = useState(CONNECTING)
  const [attempt, setAttempt] = useState(0)

  useEffect(
    () =>
      openLiveView(
        { url, isSmall },
        {
          mediaRef: canvasRef,
          onFrame: (blob) => drawFrame(canvasRef, blob),
          onStatus: (status) => setState({ status, error: null }),
          onError: (error) => setState({ status: 'failed', error }),
        },
      ),
    [url, isSmall, attempt],
  )

  function retry() {
    setState(CONNECTING)
    setAttempt((count) => count + 1)
  }

  return { ...state, canvasRef, retry }
}
