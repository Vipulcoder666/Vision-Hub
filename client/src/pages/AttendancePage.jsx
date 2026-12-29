import { useRef, useState } from 'react'
import AttendanceDateFilter from '@/components/attendance/AttendanceDateFilter'
import AttendanceDay from '@/components/attendance/AttendanceDay'
import AttendanceHistory from '@/components/attendance/AttendanceHistory'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { getProject } from '@/constants/projects'
import { ATTENDANCE_RANGE_DAYS } from '@/services/attendanceService'
import { getDaysAgo } from '@/utils/date'

const project = getProject('attendance')

export default function AttendancePage() {
  const today = getDaysAgo(0)
  const [day, setDay] = useState(today)
  const dateInputRef = useRef(null)

  function showDayFromHistory(selectedDay) {
    setDay(selectedDay)
    // The selected day renders above the history, so bring it into view.
    dateInputRef.current.focus()
  }

  return (
    <>
      <ProjectHeader project={project} />

      <section aria-label="Daily attendance" className="mt-8">
        <div className="mb-4">
          <AttendanceDateFilter
            inputRef={dateInputRef}
            day={day}
            min={getDaysAgo(ATTENDANCE_RANGE_DAYS - 1)}
            max={today}
            onChange={setDay}
          />
        </div>
        <AttendanceDay key={day} day={day} />
      </section>

      <section aria-labelledby="attendance-history-heading" className="mt-10">
        <SectionHeading
          id="attendance-history-heading"
          title="Attendance history"
          note="Demo data for the last 10 working days"
        />
        <div className="rounded-md border border-line bg-surface">
          <AttendanceHistory onSelectDay={showDayFromHistory} />
        </div>
      </section>
    </>
  )
}
