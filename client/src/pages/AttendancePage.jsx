import { useRef, useState } from 'react'
import AttendanceDateFilter from '@/components/attendance/AttendanceDateFilter'
import AttendanceDay from '@/components/attendance/AttendanceDay'
import AttendanceHistory from '@/components/attendance/AttendanceHistory'
import RecognitionStats from '@/components/attendance/RecognitionStats'
import DetectionWorkspace from '@/components/detection/DetectionWorkspace'
import ProjectHeader from '@/components/ui/ProjectHeader'
import SectionHeading from '@/components/ui/SectionHeading'
import { getProject } from '@/constants/projects'
import { useDetectionSession } from '@/hooks/useDetectionSession'
import { useVideoSource } from '@/hooks/useVideoSource'
import { ATTENDANCE_RANGE_DAYS, subscribeToAttendance } from '@/services/attendanceService'
import { mergeMarks } from '@/utils/attendance'
import { getDaysAgo } from '@/utils/date'

const project = getProject('attendance')
const NO_MARKS = []

export default function AttendancePage() {
  const today = getDaysAgo(0)
  const [day, setDay] = useState(today)
  const [savedMarks, setSavedMarks] = useState(NO_MARKS)
  const dateInputRef = useRef(null)

  const { isRunning, result, start, stop } = useDetectionSession(subscribeToAttendance)
  const videoSource = useVideoSource({ initialType: 'cctv', onDisconnect: stopSession })

  const withSource = (marks, sourceLabel) => marks.map((mark) => ({ ...mark, sourceLabel }))
  const liveMarks = isRunning && result ? withSource(result.marks, videoSource.source?.label) : NO_MARKS
  const isToday = day === today

  function startSession() {
    setDay(today)
    start(videoSource.source.label)
  }

  function stopSession() {
    const session = stop()
    if (!session?.result) return
    setSavedMarks((marks) =>
      mergeMarks(marks, withSource(session.result.marks, session.sourceLabel)),
    )
  }

  function showDayFromHistory(selectedDay) {
    setDay(selectedDay)
    // The selected day renders above the history, so bring it into view.
    dateInputRef.current.focus()
  }

  return (
    <>
      <ProjectHeader project={project} />

      <div className="mt-8">
        <DetectionWorkspace
          taskName="attendance"
          videoSource={videoSource}
          isRunning={isRunning}
          onStart={startSession}
          onStop={stopSession}
        />
      </div>

      <section aria-labelledby="recognition-heading" className="mt-10">
        <SectionHeading
          id="recognition-heading"
          title="Live recognition"
          note={result && !isRunning ? 'Demo data from the last session' : 'Demo data'}
        />
        <RecognitionStats result={result} />
      </section>

      <section aria-labelledby="attendance-heading" className="mt-10">
        <SectionHeading
          id="attendance-heading"
          title={isToday ? "Today's attendance" : 'Attendance'}
          note={
            isToday
              ? 'Demo data. Marks are cleared when you leave this page.'
              : 'Demo data'
          }
          action={
            <AttendanceDateFilter
              inputRef={dateInputRef}
              day={day}
              min={getDaysAgo(ATTENDANCE_RANGE_DAYS - 1)}
              max={today}
              onChange={setDay}
            />
          }
        />
        <AttendanceDay
          key={day}
          day={day}
          isToday={isToday}
          marks={isToday ? mergeMarks(savedMarks, liveMarks) : NO_MARKS}
        />
      </section>

      <section aria-labelledby="attendance-history-heading" className="mt-10">
        <SectionHeading
          id="attendance-history-heading"
          title="Attendance history"
          note="Demo data for the previous 10 working days"
        />
        <div className="rounded-md border border-line bg-surface">
          <AttendanceHistory onSelectDay={showDayFromHistory} />
        </div>
      </section>
    </>
  )
}
