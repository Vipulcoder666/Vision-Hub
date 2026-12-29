export const ATTENDANCE_STATUS = {
  present: { label: 'Present', tone: 'success' },
  absent: { label: 'Absent', tone: 'danger' },
  notMarked: { label: 'Not marked', tone: 'neutral' },
}

/** The AI service needs this many usable photos to add somebody. */
export const MIN_EMPLOYEE_PHOTOS = 3
