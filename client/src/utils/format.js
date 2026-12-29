const numberFormat = new Intl.NumberFormat('en-IN')
const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export const formatNumber = (value) => numberFormat.format(value)

export function formatRelativeTime(isoDate) {
  const minutes = Math.round((Date.now() - new Date(isoDate)) / 60_000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return relativeFormat.format(-minutes, 'minute')
  if (minutes < 24 * 60) return relativeFormat.format(-Math.round(minutes / 60), 'hour')
  return relativeFormat.format(-Math.round(minutes / (24 * 60)), 'day')
}
