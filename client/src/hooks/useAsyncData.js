import { useEffect, useState } from 'react'

const LOADING = { status: 'loading', data: null }

/** `load` must be a stable reference, otherwise the request repeats on every render. */
export function useAsyncData(load) {
  const [state, setState] = useState(LOADING)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isStale = false

    load().then(
      (data) => !isStale && setState({ status: 'success', data }),
      () => !isStale && setState({ status: 'error', data: null }),
    )

    return () => {
      isStale = true
    }
  }, [load, attempt])

  const retry = () => {
    setState(LOADING)
    setAttempt((count) => count + 1)
  }

  /** Loads again while the current data stays on screen. */
  const refresh = () => setAttempt((count) => count + 1)

  return { ...state, retry, refresh }
}
