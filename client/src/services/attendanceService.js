import { createMockAttendance, mockEmployees, mockRecognitionFrames } from '@/mocks/attendance'
import { mockResponse } from '@/services/mockResponse'
import { summariseAttendance } from '@/utils/attendance'
import { getDaysAgo } from '@/utils/date'
import { formatTime } from '@/utils/format'

const RESULT_INTERVAL_MS = 1500
const HISTORY_LENGTH = 10

/** The mock data covers this many days, including today. */
export const ATTENDANCE_RANGE_DAYS = 30

/** Today starts with nobody marked. A recognition session fills it in. */
export function getAttendance(day) {
  const isToday = day === getDaysAgo(0)
  return mockResponse(
    isToday
      ? mockEmployees.map((employee) => ({ ...employee, status: 'notMarked' }))
      : createMockAttendance(day),
  )
}

/** Finished working days, most recent first. */
export function getAttendanceHistory() {
  const history = Array.from({ length: ATTENDANCE_RANGE_DAYS - 1 }, (_, index) =>
    getDaysAgo(index + 1),
  )
    .map((day) => ({ id: day, day, ...summariseAttendance(createMockAttendance(day)) }))
    .filter((entry) => entry.total > 0)
    .slice(0, HISTORY_LENGTH)

  return mockResponse(history)
}

/**
 * Replays mock recognitions on a timer. A WebSocket subscription can replace this with the same
 * shape. `marks` holds each recognised employee once, at the time they were first seen.
 */
export function subscribeToAttendance(onResult) {
  const marks = new Map()
  const unknownPeople = new Set()
  let frameIndex = 0

  const timer = setInterval(() => {
    const frame = mockRecognitionFrames[frameIndex % mockRecognitionFrames.length]
    const { employeeId, unknownPersonId, confidence, peopleInFrame, framesPerSecond } = frame
    frameIndex += 1

    if (unknownPersonId) unknownPeople.add(unknownPersonId)
    if (employeeId && !marks.has(employeeId)) {
      const { name } = mockEmployees.find((employee) => employee.id === employeeId)
      marks.set(employeeId, { employeeId, name, confidence, markedAt: formatTime(new Date()) })
    }

    onResult({
      peopleInFrame,
      framesPerSecond,
      unknownPeople: unknownPeople.size,
      marks: [...marks.values()],
    })
  }, RESULT_INTERVAL_MS)

  return () => clearInterval(timer)
}
