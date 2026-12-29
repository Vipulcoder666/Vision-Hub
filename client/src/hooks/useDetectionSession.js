import { useEffect, useRef, useState } from 'react'

/**
 * Runs one detection session at a time.
 * `subscribe(onResult)` must start sending results and return a function that stops them.
 */
export function useDetectionSession(subscribe) {
  const [isRunning, setIsRunning] = useState(false)
  const [result, setResult] = useState(null)
  const sessionRef = useRef(null)

  useEffect(
    () => () => {
      sessionRef.current?.unsubscribe()
      sessionRef.current = null
    },
    [],
  )

  function start(sourceLabel) {
    if (sessionRef.current) return

    const session = { sourceLabel, startedAt: new Date(), lastResult: null }
    session.unsubscribe = subscribe((nextResult) => {
      session.lastResult = nextResult
      setResult(nextResult)
    })

    sessionRef.current = session
    setResult(null)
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

  return { isRunning, result, start, stop }
}
