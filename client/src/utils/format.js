import { parseDay } from '@/utils/date'

const numberFormat = new Intl.NumberFormat('en-IN')
const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const percentFormat = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 0 })
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
const dayFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const shortDayFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })

export const formatNumber = (value) => numberFormat.format(value)

export function formatRelativeTime(isoDate) {
  const minutes = Math.round((Date.now() - new Date(isoDate)) / 60_000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return relativeFormat.format(-minutes, 'minute')
  if (minutes < 24 * 60) return relativeFormat.format(-Math.round(minutes / 60), 'hour')
  return relativeFormat.format(-Math.round(minutes / (24 * 60)), 'day')
}

export const formatPercent = (ratio) => percentFormat.format(ratio)

export const formatDateTime = (isoDate) => dateTimeFormat.format(new Date(isoDate))

export function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

export const formatDay = (dayString) => dayFormat.format(parseDay(dayString))

export const formatShortDay = (dayString) => shortDayFormat.format(parseDay(dayString))

/** 24-hour local time, such as 09:05. */
export const formatTime = (date) => timeFormat.format(date)
