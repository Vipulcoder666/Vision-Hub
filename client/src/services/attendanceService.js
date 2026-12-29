import { createMockAttendance } from '@/mocks/attendance'
import { mockResponse } from '@/services/mockResponse'
import { getDaysAgo } from '@/utils/date'

const HISTORY_LENGTH = 10

/** The mock data covers this many days, including today. */
export const ATTENDANCE_RANGE_DAYS = 30

function summarise(records) {
  const present = records.filter((record) => record.status === 'present').length
  return {
    total: records.length,
    present,
    absent: records.length - present,
    rate: records.length ? present / records.length : 0,
  }
}

export function getAttendance(day) {
  const isToday = day === getDaysAgo(0)
  const records = createMockAttendance(day).map((record) =>
    // The working day is still open, so nobody has checked out yet.
    isToday ? { ...record, checkOut: null } : record,
  )
  return mockResponse({ records, summary: summarise(records) })
}

/** Most recent working days first. */
export function getAttendanceHistory() {
  const history = Array.from({ length: ATTENDANCE_RANGE_DAYS }, (_, index) => getDaysAgo(index))
    .map((day) => ({ id: day, day, ...summarise(createMockAttendance(day)) }))
    .filter((entry) => entry.total > 0)
    .slice(0, HISTORY_LENGTH)

  return mockResponse(history)
}
