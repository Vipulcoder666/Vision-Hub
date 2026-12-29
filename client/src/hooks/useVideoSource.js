import { useEffect, useRef, useState } from 'react'
import { getCameraErrorMessage } from '@/utils/videoSource'

const stopStream = (stream) => stream.getTracks().forEach((track) => track.stop())

/**
 * Owns the selected video source and the browser resources behind it.
 * `onDisconnect` runs when a webcam stops by itself, for example when it is unplugged.
 */
export function useVideoSource({ initialType = 'webcam', onDisconnect }) {
  const [type, setType] = useState(initialType)
  const [source, setSource] = useState(null)
  const [error, setError] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)

  const releaseRef = useRef(null)
  const requestRef = useRef(0)

  function release() {
    // A new request id makes any pending camera prompt stale.
    requestRef.current += 1
    releaseRef.current?.()
    releaseRef.current = null
  }

  useEffect(() => release, [])

  function clear(message = null) {
    release()
    setSource(null)
    setError(message)
    setIsConnecting(false)
  }

  function changeType(nextType) {
    clear()
    setType(nextType)
  }

  async function connectWebcam() {
    clear()

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access needs a supported browser and a secure (HTTPS) connection.')
      return
    }

    const request = requestRef.current
    setIsConnecting(true)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        // Recognising faces needs more detail than the usual 640 px.
        video: { width: { ideal: 1280 } },
        audio: false,
      })

      if (request !== requestRef.current) {
        stopStream(stream)
        return
      }

      const [track] = stream.getVideoTracks()
      track.addEventListener('ended', () => {
        clear('The camera was disconnected.')
        onDisconnect()
      })

      releaseRef.current = () => stopStream(stream)
      setSource({ type: 'webcam', stream, label: track.label || 'Webcam' })
      setIsConnecting(false)
    } catch (cameraError) {
      if (request === requestRef.current) clear(getCameraErrorMessage(cameraError))
    }
  }

  function selectFile(file) {
    if (!file.type.startsWith('video/')) {
      clear('Choose a video file, such as MP4 or WebM.')
      return
    }

    clear()
    const url = URL.createObjectURL(file)
    releaseRef.current = () => URL.revokeObjectURL(url)
    setSource({ type: 'upload', url, label: file.name })
  }

  /** Sample cameras from demo discovery have no `url`, so they can be chosen but not started. */
  function selectCctv({ label, url = null }) {
    clear()
    setSource({ type: 'cctv', label, url })
  }

  return {
    type,
    source,
    error,
    isConnecting,
    changeType,
    connectWebcam,
    selectFile,
    selectCctv,
    clear,
  }
}
