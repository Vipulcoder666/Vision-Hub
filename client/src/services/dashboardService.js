import { requestJson } from '@/services/aiService'

/** `{ activeSessions, totalDetections, activity }` */
export const getDashboardOverview = () => requestJson('/overview')
