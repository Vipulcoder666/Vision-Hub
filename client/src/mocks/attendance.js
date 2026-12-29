import { parseDay } from '@/utils/date'

const MS_PER_DAY = 86_400_000
const SUNDAY = 0

const mockEmployees = [
  { id: 'EMP-001', name: 'Aarav Mehta', department: 'Production' },
  { id: 'EMP-002', name: 'Diya Nair', department: 'Quality' },
  { id: 'EMP-003', name: 'Kabir Singh', department: 'Production' },
  { id: 'EMP-004', name: 'Ishita Rao', department: 'Accounts' },
  { id: 'EMP-005', name: 'Rohan Das', department: 'Maintenance' },
  { id: 'EMP-006', name: 'Sara Khan', department: 'Quality' },
  { id: 'EMP-007', name: 'Manav Joshi', department: 'Production' },
  { id: 'EMP-008', name: 'Neha Kulkarni', department: 'Human Resources' },
  { id: 'EMP-009', name: 'Arjun Pillai', department: 'Stores' },
  { id: 'EMP-010', name: 'Pooja Verma', department: 'Production' },
  { id: 'EMP-011', name: 'Farhan Ali', department: 'Maintenance' },
  { id: 'EMP-012', name: 'Tara Bose', department: 'Stores' },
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
    const isPresent = seed % 100 >= 12

    return {
      ...employee,
      status: isPresent ? 'present' : 'absent',
      checkIn: isPresent ? toTime(9, (seed >>> 8) % 28) : null,
      checkOut: isPresent ? toTime(18, (seed >>> 16) % 45) : null,
    }
  })
}
