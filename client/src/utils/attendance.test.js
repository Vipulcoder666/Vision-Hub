import { describe, expect, it } from 'vitest'
import { applyMarks, mergeMarks, summariseAttendance } from '@/utils/attendance'

const mark = (employeeId, markedAt) => ({ employeeId, markedAt, confidence: 0.9, sourceLabel: 'Gate' })

describe('mergeMarks', () => {
  it('keeps the first time an employee was seen', () => {
    const merged = mergeMarks([mark('A', '09:00')], [mark('A', '11:30'), mark('B', '11:31')])
    expect(merged.map((entry) => [entry.employeeId, entry.markedAt])).toEqual([
      ['A', '09:00'],
      ['B', '11:31'],
    ])
  })
})

describe('applyMarks', () => {
  it('marks recognised employees present and leaves the rest alone', () => {
    const records = [
      { id: 'A', name: 'Asha', status: 'notMarked' },
      { id: 'B', name: 'Bilal', status: 'notMarked' },
    ]
    const [first, second] = applyMarks(records, [mark('A', '09:00')])
    expect(first).toMatchObject({ name: 'Asha', status: 'present', markedAt: '09:00' })
    expect(second).toBe(records[1])
  })

  it('does not overwrite an employee who is already present', () => {
    const record = { id: 'A', status: 'present', markedAt: '08:55' }
    expect(applyMarks([record], [mark('A', '09:00')])).toEqual([record])
  })
})

describe('summariseAttendance', () => {
  it('counts everyone who is not present as absent', () => {
    const records = [{ status: 'present' }, { status: 'absent' }, { status: 'notMarked' }]
    expect(summariseAttendance(records)).toEqual({ total: 3, present: 1, absent: 2, rate: 1 / 3 })
  })

  it('returns a zero rate for an empty day', () => {
    expect(summariseAttendance([]).rate).toBe(0)
  })
})
