import { mockHumanFrames, mockHumanSessions } from '@/mocks/humanDetection'
import { mockResponse } from '@/services/mockResponse'

const RESULT_INTERVAL_MS = 1000

export function getHumanDetectionHistory() {
  const now = Date.now()

  return mockResponse(
    mockHumanSessions.map(({ hoursAgo, ...session }) => ({
      ...session,
      startedAt: new Date(now - hoursAgo * 3_600_000).toISOString(),
    })),
  )
}

/** Replays mock results on a timer. A WebSocket subscription can replace this with the same shape. */
export function subscribeToHumanDetection(onResult) {
  let frameIndex = 0
  let totalPeople = 0

  const timer = setInterval(() => {
    const { newPeople, ...frame } = mockHumanFrames[frameIndex % mockHumanFrames.length]
    frameIndex += 1
    totalPeople += newPeople
    onResult({ ...frame, totalPeople })
  }, RESULT_INTERVAL_MS)

  return () => clearInterval(timer)
}
