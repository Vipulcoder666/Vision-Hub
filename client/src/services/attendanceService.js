import { openDetectionSocket, requestJson } from '@/services/aiService'
import { getRate } from '@/utils/attendance'

/** Every employee enrolled by that day, with the time they were marked. */
export const getAttendance = (day) => requestJson(`/attendance?day=${day}`)

/** Past days on which somebody was marked, most recent first. */
export async function getAttendanceHistory() {
  const history = await requestJson('/attendance/history')
  return history.map(({ day, present, total }) => ({
    id: day,
    day,
    present,
    total,
    absent: total - present,
    rate: getRate(present, total),
  }))
}

/**
 * Results: `{ boxes, peopleInFrame, unknownPeople, marks, isSaved, framesPerSecond }`.
 * `marks` holds each recognised employee once. Recorded videos are never saved as attendance.
 */
export const subscribeToAttendance = (session) => openDetectionSocket('attendance', session)
