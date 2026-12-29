import { parseDay } from '@/utils/date'

const MS_PER_DAY = 86_400_000
const SUNDAY = 0
const mockCameras = ['Office Entrance', 'Reception']

export const mockEmployees = [
  { id: 'EMP-001', name: 'Aarav Mehta' },
  { id: 'EMP-002', name: 'Diya Nair' },
  { id: 'EMP-003', name: 'Kabir Singh' },
  { id: 'EMP-004', name: 'Ishita Rao' },
  { id: 'EMP-005', name: 'Rohan Das' },
  { id: 'EMP-006', name: 'Sara Khan' },
  { id: 'EMP-007', name: 'Manav Joshi' },
  { id: 'EMP-008', name: 'Neha Kulkarni' },
  { id: 'EMP-009', name: 'Arjun Pillai' },
  { id: 'EMP-010', name: 'Pooja Verma' },
  { id: 'EMP-011', name: 'Farhan Ali' },
  { id: 'EMP-012', name: 'Tara Bose' },
]

/** Two employees never appear, and one person is not recognised. */
export const mockRecognitionFrames = [
  { peopleInFrame: 1, employeeId: 'EMP-003', confidence: 0.94, framesPerSecond: 21 },
  { peopleInFrame: 2, employeeId: 'EMP-008', confidence: 0.91, framesPerSecond: 20 },
  { peopleInFrame: 2, employeeId: 'EMP-001', confidence: 0.96, framesPerSecond: 21 },
  { peopleInFrame: 1, unknownPersonId: 'unknown-1', framesPerSecond: 22 },
  { peopleInFrame: 1, employeeId: 'EMP-010', confidence: 0.88, framesPerSecond: 22 },
  { peopleInFrame: 3, employeeId: 'EMP-005', confidence: 0.92, framesPerSecond: 19 },
  { peopleInFrame: 3, employeeId: 'EMP-002', confidence: 0.95, framesPerSecond: 19 },
  { peopleInFrame: 0, framesPerSecond: 23 },
  { peopleInFrame: 1, employeeId: 'EMP-012', confidence: 0.9, framesPerSecond: 22 },
  { peopleInFrame: 2, employeeId: 'EMP-007', confidence: 0.93, framesPerSecond: 21 },
  { peopleInFrame: 2, employeeId: 'EMP-006', confidence: 0.89, framesPerSecond: 20 },
  { peopleInFrame: 1, employeeId: 'EMP-009', confidence: 0.94, framesPerSecond: 22 },
]

const toTime = (hour, minute) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`

// Integer hash, so neighbouring days and employees get unrelated values.
function getSeed(dayNumber, index) {
  let seed = Math.imul(dayNumber * 100 + index, 2654435761)
  seed = Math.imul(seed ^ (seed >>> 15), 2246822519)
  return (seed ^ (seed >>> 13)) >>> 0
}

/** Same day, same records: values derive from the date, so filters and history always agree. */
export function createMockAttendance(day) {
  const date = parseDay(day)
  if (date.getDay() === SUNDAY) return []

  const dayNumber = Math.floor(date.getTime() / MS_PER_DAY)

  return mockEmployees.map((employee, index) => {
    const seed = getSeed(dayNumber, index)
    if (seed % 100 < 12) return { ...employee, status: 'absent' }

    return {
      ...employee,
      status: 'present',
      markedAt: toTime(9, (seed >>> 8) % 28),
      confidence: 0.86 + ((seed >>> 16) % 12) / 100,
      sourceLabel: mockCameras[(seed >>> 4) % mockCameras.length],
    }
  })
}
