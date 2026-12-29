import { openDetectionSocket } from '@/services/aiService'

/** Results: `{ boxes, frameWidth, frameHeight, peopleInFrame, totalPeople, confidence, framesPerSecond }`. */
export const subscribeToHumanDetection = (session) => openDetectionSocket('human-detection', session)
