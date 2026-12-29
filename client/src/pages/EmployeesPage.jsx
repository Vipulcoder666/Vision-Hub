import { useState } from 'react'
import AddEmployeeForm from '@/components/employees/AddEmployeeForm'
import AddPhotosModal from '@/components/employees/AddPhotosModal'
import DeleteEmployeeModal from '@/components/employees/DeleteEmployeeModal'
import EmployeeTable from '@/components/employees/EmployeeTable'
import ErrorState from '@/components/ui/ErrorState'
import LoadingState from '@/components/ui/LoadingState'
import { useAsyncData } from '@/hooks/useAsyncData'
import { getEmployees } from '@/services/employeeService'

export default function EmployeesPage() {
  const { status, data: employees, retry, refresh } = useAsyncData(getEmployees)
  const [dialog, setDialog] = useState(null)
  const closeDialog = () => setDialog(null)

  function handleDeleted() {
    closeDialog()
    refresh()
  }

  return (
    <>
      <title>Employees | VisionHub</title>
      <h1 className="text-2xl font-semibold tracking-tight">Employees</h1>
      <p className="mt-1.5 max-w-2xl text-muted">
        The attendance camera compares faces with these photos. Only a small face picture and its
        face data are kept, in a database on this computer. Changes apply from the next session.
      </p>

      <div className="mt-8 grid grid-cols-1 items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <AddEmployeeForm onAdded={refresh} />
        <section aria-label="Employee list" className="rounded-md border border-line bg-surface">
          {status === 'loading' && <LoadingState label="Loading employees" />}
          {status === 'error' && <ErrorState title="Could not load employees" onRetry={retry} />}
          {status === 'success' && (
            <EmployeeTable
              employees={employees}
              onAddPhotos={(employee) => setDialog({ type: 'photos', employee })}
              onDelete={(employee) => setDialog({ type: 'delete', employee })}
            />
          )}
        </section>
      </div>

      {dialog?.type === 'photos' && (
        <AddPhotosModal employee={dialog.employee} onAdded={refresh} onClose={closeDialog} />
      )}
      {dialog?.type === 'delete' && (
        <DeleteEmployeeModal
          employee={dialog.employee}
          onDeleted={handleDeleted}
          onClose={closeDialog}
        />
      )}
    </>
  )
}
