/** `fire` and `smoke` hold the detection confidence, and are left out when nothing is seen. */
export const mockFireSmokeFrames = [
  { framesPerSecond: 24 },
  { framesPerSecond: 25 },
  { framesPerSecond: 24 },
  { smoke: 0.71, framesPerSecond: 23 },
  { smoke: 0.82, framesPerSecond: 22 },
  { smoke: 0.88, fire: 0.76, framesPerSecond: 21 },
  { smoke: 0.9, fire: 0.91, framesPerSecond: 21 },
  { smoke: 0.84, framesPerSecond: 22 },
  { framesPerSecond: 24 },
  { framesPerSecond: 25 },
]

export const mockFireSmokeAlerts = [
  { id: 'alert-3', type: 'smoke', confidence: 0.86, sourceLabel: 'Warehouse B', hoursAgo: 3 },
  { id: 'alert-2', type: 'fire', confidence: 0.93, sourceLabel: 'fire-drill.mp4', hoursAgo: 47 },
  { id: 'alert-1', type: 'smoke', confidence: 0.79, sourceLabel: 'fire-drill.mp4', hoursAgo: 47.02 },
]
