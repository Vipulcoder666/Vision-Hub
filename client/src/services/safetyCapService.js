import { openDetectionSocket, requestJson } from '@/services/aiService'

export const getSafetyCapHistory = () => requestJson('/sessions/safety-cap-detection')

/** Results: `{ boxes, withHelmet, withoutHelmet, confidence, framesPerSecond }`. */
export const subscribeToSafetyCap = (session) =>
  openDetectionSocket('safety-cap-detection', session)
