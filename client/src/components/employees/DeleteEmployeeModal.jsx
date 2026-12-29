import { useState } from 'react'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { deleteEmployee } from '@/services/employeeService'

export default function DeleteEmployeeModal({ employee, onDeleted, onClose }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState(null)

  async function handleDelete() {
    setIsDeleting(true)
    setError(null)
    try {
      await deleteEmployee(employee.id)
      onDeleted()
    } catch (deleteError) {
      setError(deleteError.message)
      setIsDeleting(false)
    }
  }

  return (
    <Modal title={`Delete ${employee.name}?`} onClose={onClose}>
      <p className="text-sm text-muted">
        This also deletes their photos, face data and all their attendance records. It cannot be
        undone.
      </p>
      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" disabled={isDeleting} onClick={handleDelete}>
          Delete employee
        </Button>
      </div>
    </Modal>
  )
}
