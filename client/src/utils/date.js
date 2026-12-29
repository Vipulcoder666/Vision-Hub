/** Day values are local `YYYY-MM-DD` strings, the format used by `<input type="date">`. */
export function toDayString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// Without a time, `new Date('YYYY-MM-DD')` is read as UTC and can land on the previous day.
export const parseDay = (dayString) => new Date(`${dayString}T00:00`)

export const getHoursAgo = (hours) => new Date(Date.now() - hours * 3_600_000).toISOString()

export function getDaysAgo(count) {
  const date = new Date()
  date.setDate(date.getDate() - count)
  return toDayString(date)
}
