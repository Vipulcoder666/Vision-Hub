import { mockSafetyCapFrames, mockSafetyCapSessions } from '@/mocks/safetyCap'
import { mockResponse, replayFrames } from '@/services/mockResponse'
import { getHoursAgo } from '@/utils/date'

const RESULT_INTERVAL_MS = 1000

export function getSafetyCapHistory() {
  return mockResponse(
    mockSafetyCapSessions.map(({ hoursAgo, ...session }) => ({
      ...session,
      startedAt: getHoursAgo(hoursAgo),
    })),
  )
}

/** Replays mock results on a timer. A WebSocket subscription can replace this with the same shape. */
export function subscribeToSafetyCap({ onResult }) {
  let withHelmet = 0
  let withoutHelmet = 0

  return replayFrames(mockSafetyCapFrames, RESULT_INTERVAL_MS, (frame) => {
    withHelmet += frame.withHelmet
    withoutHelmet += frame.withoutHelmet
    onResult({ ...frame, withHelmet, withoutHelmet })
  })
}
