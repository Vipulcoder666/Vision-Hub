export const mockHumanFrames = [
  { peopleInFrame: 1, newPeople: 1, confidence: 0.91, framesPerSecond: 24 },
  { peopleInFrame: 2, newPeople: 1, confidence: 0.88, framesPerSecond: 25 },
  { peopleInFrame: 2, newPeople: 0, confidence: 0.9, framesPerSecond: 24 },
  { peopleInFrame: 4, newPeople: 2, confidence: 0.83, framesPerSecond: 22 },
  { peopleInFrame: 3, newPeople: 0, confidence: 0.86, framesPerSecond: 23 },
  { peopleInFrame: 3, newPeople: 1, confidence: 0.87, framesPerSecond: 24 },
  { peopleInFrame: 1, newPeople: 0, confidence: 0.93, framesPerSecond: 25 },
]

export const mockHumanSessions = [
  { id: 'session-3', sourceLabel: 'Main Entrance', hoursAgo: 3, durationSeconds: 1845, totalPeople: 126, confidence: 0.89 },
  { id: 'session-2', sourceLabel: 'Reception', hoursAgo: 26, durationSeconds: 920, totalPeople: 41, confidence: 0.92 },
  { id: 'session-1', sourceLabel: 'lobby-test.mp4', hoursAgo: 51, durationSeconds: 74, totalPeople: 9, confidence: 0.85 },
]
