import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { subscribeToFireSmoke } from '@/services/fireSmokeService'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('raises one alert per hazard while it stays visible, and a new one when it returns', () => {
  const onResult = vi.fn()
  const unsubscribe = subscribeToFireSmoke({ onResult })
  const alertTypes = () => onResult.mock.lastCall[0].alerts.map((alert) => alert.type)

  vi.advanceTimersByTime(10_000)
  expect(alertTypes()).toEqual(['fire', 'smoke'])

  vi.advanceTimersByTime(10_000)
  expect(alertTypes()).toEqual(['fire', 'smoke', 'fire', 'smoke'])

  unsubscribe()
  vi.advanceTimersByTime(5_000)
  expect(onResult).toHaveBeenCalledTimes(20)
})
