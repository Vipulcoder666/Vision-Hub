import { expect, it } from 'vitest'
import { getCompliance } from '@/utils/safetyCap'

it('is the share of people wearing a helmet', () => {
  expect(getCompliance({ withHelmet: 3, withoutHelmet: 1 })).toBe(0.75)
})

it('is null when nobody has been seen', () => {
  expect(getCompliance({ withHelmet: 0, withoutHelmet: 0 })).toBeNull()
})
