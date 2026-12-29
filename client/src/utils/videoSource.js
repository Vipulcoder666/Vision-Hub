const CAMERA_ERROR_MESSAGES = {
  NotAllowedError: 'Camera access was blocked. Allow it in your browser settings and try again.',
  NotFoundError: 'No camera was found on this device.',
  NotReadableError: 'The camera is being used by another application.',
}

export function getCameraErrorMessage(error) {
  return CAMERA_ERROR_MESSAGES[error.name] ?? 'The camera could not be started. Try again.'
}

/** Returns the camera host, or null when the address is not a valid RTSP URL. */
export function getRtspHost(address) {
  try {
    const url = new URL(address.trim())
    return ['rtsp:', 'rtsps:'].includes(url.protocol) && url.host ? url.host : null
  } catch {
    return null
  }
}
