import { Users } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EmployeesLink() {
  return (
    <Link
      to="/projects/attendance/employees"
      className="inline-flex h-9 items-center gap-2 rounded border border-line-strong px-3.5 text-sm font-medium transition-colors hover:bg-raised"
    >
      <Users aria-hidden="true" className="size-4" />
      Manage employees
    </Link>
  )
}
