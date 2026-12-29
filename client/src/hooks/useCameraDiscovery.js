import { useSyncExternalStore } from 'react'
import { scanForCameras } from '@/services/onvifService'
import { mergeDevices } from '@/utils/cameraStream'

/**
 * Found cameras are shared by every page, so one scan is enough. They live only in memory: camera
 * passwords are never stored, and everything is forgotten when the page is reloaded.
 */
let state = { status: 'idle', devices: [], error: null }
let controller = null
const listeners = new Set()

function setState(changes) {
  state = { ...state, ...changes }
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

async function start({ username, password, address }) {
  if (controller) return
  const scan = new AbortController()
  controller = scan
  setState({ status: 'scanning', error: null })

  try {
    const found = await scanForCameras({ username, password, address }, scan.signal)
    if (scan.signal.aborted) return
    const devices = mergeDevices(state.devices, found, { username, password })
    setState({ status: 'finished', devices })
  } catch (error) {
    if (scan.signal.aborted) return
    setState({ status: 'idle', error: error.message })
  }
  controller = null
}

function stop() {
  controller?.abort()
  controller = null
  setState({ status: 'idle' })
}

export function useCameraDiscovery() {
  return { ...useSyncExternalStore(subscribe, () => state), start, stop }
}
