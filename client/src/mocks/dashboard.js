export const mockActiveSessions = 2

export const mockDetectionsByProject = {
  'human-detection': 962,
  'fire-smoke-detection': 14,
  'safety-cap-detection': 308,
}

export const mockActivity = [
  { id: 'act-1', projectSlug: 'safety-cap-detection', message: 'Person without a helmet at Loading Bay', minutesAgo: 6, isAlert: true },
  { id: 'act-2', projectSlug: 'human-detection', message: 'Session started on Main Entrance', minutesAgo: 24 },
  { id: 'act-3', projectSlug: 'attendance', message: '9 employees marked present at Office Entrance', minutesAgo: 71 },
  { id: 'act-4', projectSlug: 'fire-smoke-detection', message: 'Smoke detected in Warehouse B', minutesAgo: 190, isAlert: true },
  { id: 'act-5', projectSlug: 'onvif-discovery', message: 'Network scan found 4 cameras', minutesAgo: 1510 },
]
