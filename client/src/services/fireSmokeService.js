import { openDetectionSocket, requestJson } from '@/services/aiService'

export const getFireSmokeAlerts = () => requestJson('/alerts')

/**
 * Results: `{ boxes, fireConfidence, smokeConfidence, alerts, framesPerSecond }`.
 * A hazard raises one alert when it appears, not one for every frame it stays visible.
 */
export const subscribeToFireSmoke = (session) =>
  openDetectionSocket('fire-smoke-detection', session)
