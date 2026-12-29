/** Marks: `{ employeeId, markedAt, confidence, sourceLabel }`. */
export function applyMarks(records, marks) {
  const marksByEmployee = new Map(marks.map((mark) => [mark.employeeId, mark]))

  return records.map((record) => {
    const mark = marksByEmployee.get(record.id)
    if (!mark || record.status === 'present') return record
    const { markedAt, confidence, sourceLabel } = mark
    return { ...record, status: 'present', markedAt, confidence, sourceLabel }
  })
}

/** Keeps the first mark for each employee, so being seen again does not change their time. */
export function mergeMarks(savedMarks, newMarks) {
  const savedIds = new Set(savedMarks.map((mark) => mark.employeeId))
  return [...savedMarks, ...newMarks.filter((mark) => !savedIds.has(mark.employeeId))]
}

export const getRate = (present, total) => (total > 0 ? present / total : 0)

export function summariseAttendance(records) {
  const present = records.filter((record) => record.status === 'present').length
  return {
    total: records.length,
    present,
    absent: records.length - present,
    rate: getRate(present, records.length),
  }
}
