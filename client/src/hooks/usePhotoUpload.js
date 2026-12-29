import { useState } from 'react'

const IDLE = { status: 'idle', result: null, error: null }

/** Runs one upload at a time and keeps its outcome: `{ status, result, error, run }`. */
export function usePhotoUpload() {
  const [state, setState] = useState(IDLE)

  /** Resolves to true when the upload was saved. */
  async function run(upload) {
    setState({ ...IDLE, status: 'saving' })
    try {
      setState({ ...IDLE, status: 'saved', result: await upload() })
      return true
    } catch (error) {
      setState({ ...IDLE, status: 'error', error })
      return false
    }
  }

  return { ...state, run }
}
