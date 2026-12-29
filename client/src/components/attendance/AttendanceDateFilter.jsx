import { useState } from 'react'
import { formatDay } from '@/utils/format'

export default function AttendanceDateFilter({ inputRef, day, max, onChange }) {
  // Holds what is being typed while it is incomplete or in the future.
  const [draft, setDraft] = useState(null)
  const [previousDay, setPreviousDay] = useState(day)

  // Picking a day from the history replaces a half-typed date.
  if (day !== previousDay) {
    setPreviousDay(day)
    setDraft(null)
  }

  function handleChange(event) {
    const { value } = event.target
    const isValid = value !== '' && value <= max
    setDraft(isValid ? null : value)
    if (isValid) onChange(value)
  }

  return (
    <div>
      <label htmlFor="attendance-date" className="text-sm text-muted">
        Date
      </label>
      <input
        ref={inputRef}
        id="attendance-date"
        type="date"
        value={draft ?? day}
        max={max}
        onChange={handleChange}
        aria-invalid={draft !== null}
        aria-describedby={draft !== null ? 'attendance-date-error' : undefined}
        className="mt-1.5 block h-9 rounded border border-line-strong bg-surface px-3 text-sm aria-invalid:border-danger"
      />
      {draft !== null && (
        <p id="attendance-date-error" role="alert" className="mt-1.5 text-sm text-danger">
          Choose a date up to {formatDay(max)}.
        </p>
      )}
    </div>
  )
}
