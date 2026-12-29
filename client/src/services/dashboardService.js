import { mockActiveSessions, mockActivity, mockDetectionsByProject } from '@/mocks/dashboard'
import { mockResponse } from '@/services/mockResponse'

export function getDashboardOverview() {
  const now = Date.now()

  return mockResponse({
    activeSessions: mockActiveSessions,
    totalDetections: Object.values(mockDetectionsByProject).reduce((sum, count) => sum + count, 0),
    activity: mockActivity.map(({ minutesAgo, ...event }) => ({
      ...event,
      occurredAt: new Date(now - minutesAgo * 60_000).toISOString(),
    })),
  })
}
