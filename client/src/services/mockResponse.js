const MOCK_LATENCY_MS = 300

/** Resolves like an API call would, so pages handle loading states from the start. */
export function mockResponse(data) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(data)), MOCK_LATENCY_MS)
  })
}

/** Loops through mock frames on a timer, like a live feed. Returns a function that stops it. */
export function replayFrames(frames, intervalMs, onFrame) {
  let frameIndex = 0

  const timer = setInterval(() => {
    onFrame(frames[frameIndex % frames.length])
    frameIndex += 1
  }, intervalMs)

  return () => clearInterval(timer)
}
