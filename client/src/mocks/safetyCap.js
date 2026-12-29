/** Counts are people seen for the first time in that frame. */
export const mockSafetyCapFrames = [
  { withHelmet: 2, withoutHelmet: 0, confidence: 0.93, framesPerSecond: 23 },
  { withHelmet: 1, withoutHelmet: 1, confidence: 0.88, framesPerSecond: 22 },
  { withHelmet: 0, withoutHelmet: 0, confidence: 0.91, framesPerSecond: 24 },
  { withHelmet: 3, withoutHelmet: 0, confidence: 0.9, framesPerSecond: 21 },
  { withHelmet: 1, withoutHelmet: 0, confidence: 0.94, framesPerSecond: 23 },
  { withHelmet: 1, withoutHelmet: 1, confidence: 0.86, framesPerSecond: 22 },
  { withHelmet: 2, withoutHelmet: 0, confidence: 0.92, framesPerSecond: 23 },
]

export const mockSafetyCapSessions = [
  { id: 'session-3', sourceLabel: 'Loading Bay', hoursAgo: 1, durationSeconds: 2710, withHelmet: 58, withoutHelmet: 4 },
  { id: 'session-2', sourceLabel: 'Assembly Line', hoursAgo: 25, durationSeconds: 3600, withHelmet: 91, withoutHelmet: 2 },
  { id: 'session-1', sourceLabel: 'site-walk.mp4', hoursAgo: 73, durationSeconds: 96, withHelmet: 7, withoutHelmet: 3 },
]
