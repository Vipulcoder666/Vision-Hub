import { openDetectionSocket, requestJson } from '@/services/aiService'

export const getHumanDetectionHistory = () => requestJson('/sessions/human-detection')

/** Results: `{ boxes, peopleInFrame, totalPeople, confidence, framesPerSecond }`. */
export const subscribeToHumanDetection = (session) => openDetectionSocket('human-detection', session)
