import { useEffect, useRef, useState } from 'react'
import { drawFrame } from '@/utils/videoFrame'

/**
 * Runs one detection session at a time.
 *
 * `subscribe(session)` must start sending results to `session.onResult` and return a function that
 * stops them. Live services also use `onStatus`, `onFrame` (CCTV pictures) and `onError`.
 * `onInterrupted` runs when a session fails by itself, and should stop it like the Stop button.
 */
export function useDetectionSession(subscribe, { onInterrupted } = {}) {
  const [isRunning, setIsRunning] = useState(false)
  const [status, setStatus] = useState('connecting')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const sessionRef = useRef(null)
  // The <video> frames are read from, or the <canvas> CCTV pictures are drawn on.
  const mediaRef = useRef(null)

  useEffect(
    () => () => {
      sessionRef.current?.unsubscribe()
      sessionRef.current = null
    },
    [],
  )

  function start(source) {
    if (sessionRef.current) return

    const session = { sourceLabel: source.label, startedAt: new Date(), lastResult: null }
    session.unsubscribe = subscribe({
      source,
      mediaRef,
      onStatus: setStatus,
      onResult: (nextResult) => {
        session.lastResult = nextResult
        setResult(nextResult)
      },
      onFrame: (blob) => drawFrame(mediaRef, blob),
      onError: (message) => {
        setError(message)
        onInterrupted?.()
      },
    })

    sessionRef.current = session
    setStatus('connecting')
    setResult(null)
    setError(null)
    setIsRunning(true)
  }

  /** Returns a summary of the finished session, or null when none was running. */
  function stop() {
    const session = sessionRef.current
    if (!session) return null

    session.unsubscribe()
    sessionRef.current = null
    setIsRunning(false)

    return {
      id: crypto.randomUUID(),
      sourceLabel: session.sourceLabel,
      startedAt: session.startedAt.toISOString(),
      durationSeconds: Math.round((Date.now() - session.startedAt) / 1000),
      result: session.lastResult,
    }
  }

  return { isRunning, status, result, error, mediaRef, start, stop }
}
