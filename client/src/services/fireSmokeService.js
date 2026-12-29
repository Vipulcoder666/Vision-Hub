import { mockFireSmokeAlerts, mockFireSmokeFrames } from '@/mocks/fireSmoke'
import { mockResponse, replayFrames } from '@/services/mockResponse'
import { getHoursAgo } from '@/utils/date'

const RESULT_INTERVAL_MS = 1000
const HAZARD_TYPES = ['smoke', 'fire']

export function getFireSmokeAlerts() {
  return mockResponse(
    mockFireSmokeAlerts.map(({ hoursAgo, ...alert }) => ({
      ...alert,
      detectedAt: getHoursAgo(hoursAgo),
    })),
  )
}

/**
 * Replays mock results on a timer. A WebSocket subscription can replace this with the same shape.
 * A hazard raises one alert when it appears, not one for every frame it stays visible.
 */
export function subscribeToFireSmoke({ onResult }) {
  const visibleHazards = new Set()
  let alerts = []

  return replayFrames(mockFireSmokeFrames, RESULT_INTERVAL_MS, (frame) => {
    for (const type of HAZARD_TYPES) {
      const confidence = frame[type]
      if (confidence && !visibleHazards.has(type)) {
        visibleHazards.add(type)
        const detectedAt = new Date().toISOString()
        alerts = [{ id: crypto.randomUUID(), type, confidence, detectedAt }, ...alerts]
      } else if (!confidence) {
        visibleHazards.delete(type)
      }
    }

    onResult({
      fireConfidence: frame.fire ?? null,
      smokeConfidence: frame.smoke ?? null,
      framesPerSecond: frame.framesPerSecond,
      alerts,
    })
  })
}
