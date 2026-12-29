import { ImagePlus, Trash2, Users } from 'lucide-react'
import DataTable from '@/components/ui/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import { getEmployeePhotoUrl } from '@/services/employeeService'

export default function EmployeeTable({ employees, onAddPhotos, onDelete }) {
  const columns = [
    {
      key: 'name',
      header: 'Employee',
      render: (employee) => (
        <span className="flex items-center gap-3">
          <img
            src={getEmployeePhotoUrl(employee.id)}
            alt=""
            width={36}
            height={36}
            className="size-9 shrink-0 rounded bg-raised object-cover"
          />
          <span className="max-w-56 truncate" title={employee.name}>
            {employee.name}
          </span>
        </span>
      ),
    },
    { key: 'id', header: 'ID', truncate: true },
    { key: 'photoCount', header: 'Photos', align: 'right' },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (employee) => (
        <span className="flex justify-end gap-1">
          <IconButton
            icon={ImagePlus}
            label={`Add photos of ${employee.name}`}
            onClick={() => onAddPhotos(employee)}
          />
          <IconButton
            icon={Trash2}
            label={`Delete ${employee.name}`}
            onClick={() => onDelete(employee)}
          />
        </span>
      ),
    },
  ]

  return (
    <DataTable
      caption="Employees"
      columns={columns}
      rows={employees}
      emptyState={
        <EmptyState
          icon={Users}
          title="No employees yet"
          description="Add a name, an ID and a few photos. The camera then recognises that person."
        />
      }
    />
  )
}

function IconButton({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-9 place-items-center rounded text-muted transition-colors hover:bg-raised hover:text-ink"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}
