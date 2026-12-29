import { mockHumanFrames, mockHumanSessions } from '@/mocks/humanDetection'
import { mockResponse, replayFrames } from '@/services/mockResponse'
import { getHoursAgo } from '@/utils/date'

const RESULT_INTERVAL_MS = 1000

export function getHumanDetectionHistory() {
  return mockResponse(
    mockHumanSessions.map(({ hoursAgo, ...session }) => ({
      ...session,
      startedAt: getHoursAgo(hoursAgo),
    })),
  )
}

/** Replays mock results on a timer. A WebSocket subscription can replace this with the same shape. */
export function subscribeToHumanDetection(onResult) {
  let totalPeople = 0

  return replayFrames(mockHumanFrames, RESULT_INTERVAL_MS, ({ newPeople, ...frame }) => {
    totalPeople += newPeople
    onResult({ ...frame, totalPeople })
  })
}
