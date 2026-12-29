import { expect, it } from 'vitest'
import { toCsv } from '@/utils/csv'

const columns = [{ header: 'Value', getValue: (row) => row }]
const cell = (value) => toCsv(columns, [value]).split('\r\n').slice(1).join('\r\n')

it('writes a header row', () => {
  expect(toCsv(columns, ['a'])).toBe('Value\r\na')
})

it('quotes commas, quotes and line breaks', () => {
  expect(cell('a,b')).toBe('"a,b"')
  expect(cell('say "hi"')).toBe('"say ""hi"""')
  expect(cell('a\nb')).toBe('"a\nb"')
})

it('stops spreadsheets from running cells as formulas', () => {
  expect(cell('=1+1')).toBe("'=1+1")
  expect(cell('@SUM(A1)')).toBe("'@SUM(A1)")
})

it('writes missing values as empty cells', () => {
  expect(cell(undefined)).toBe('')
})
