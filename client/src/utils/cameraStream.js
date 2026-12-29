/** Adds the login to an RTSP address. Special characters in passwords are encoded. */
export function addLogin(url, { username, password }) {
  if (!username) return url
  const login = `${encodeURIComponent(username)}:${encodeURIComponent(password)}`
  return url.replace('://', () => `://${login}@`)
}

/** The smallest stream with enough detail, because larger ones need more CPU. */
export function pickStream(streams, minWidth) {
  // Streams are sorted from largest to smallest.
  return streams.findLast((stream) => stream.width >= minWidth) ?? streams[0]
}

export function getStreamName(streams, stream) {
  const index = streams.indexOf(stream)
  return ['Main stream', 'Sub stream'][index] ?? `Stream ${index + 1}`
}

export function getStreamDetails({ width, height, encoding }) {
  return [width > 0 && `${width} × ${height}`, encoding].filter(Boolean).join(', ')
}

/**
 * Adds the results of a new scan to the known devices. Each device keeps the login that worked for
 * it, so cameras with different passwords can be added one scan after another.
 */
export function mergeDevices(knownDevices, foundDevices, login) {
  const devices = new Map(knownDevices.map((device) => [device.id, device]))

  for (const device of foundDevices) {
    const isWorseThanKnown =
      device.status !== 'available' && devices.get(device.id)?.status === 'available'
    if (!isWorseThanKnown) devices.set(device.id, { ...device, login })
  }
  return [...devices.values()]
}

/** Every camera of every device, with the login needed to open its streams. */
export const listCameras = (devices) =>
  devices.flatMap((device) =>
    device.cameras
      .filter((camera) => camera.streams.length > 0)
      .map((camera) => ({ ...camera, ipAddress: device.ipAddress, login: device.login })),
  )
