import { useState } from 'react'
import PhotoPicker from '@/components/employees/PhotoPicker'
import PhotoReport from '@/components/employees/PhotoReport'
import Button from '@/components/ui/Button'
import { MIN_EMPLOYEE_PHOTOS } from '@/constants/attendance'
import { usePhotoUpload } from '@/hooks/usePhotoUpload'
import { addEmployee } from '@/services/employeeService'

export default function AddEmployeeForm({ onAdded }) {
  const [name, setName] = useState('')
  const [id, setId] = useState('')
  const [photos, setPhotos] = useState([])
  const [savedName, setSavedName] = useState(null)
  const { status, result, error, run } = usePhotoUpload()
  const isSaving = status === 'saving'
  const missingPhotos = MIN_EMPLOYEE_PHOTOS - photos.length

  async function handleSubmit(event) {
    event.preventDefault()
    const isSaved = await run(() => addEmployee({ id: id.trim(), name: name.trim(), photos }))
    if (!isSaved) return

    setSavedName(name.trim())
    setName('')
    setId('')
    setPhotos([])
    onAdded()
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-md border border-line bg-surface p-5">
      <fieldset disabled={isSaving} className="min-w-0 space-y-4">
        <legend className="mb-4 font-medium">Add employee</legend>
        <TextField label="Name" value={name} onChange={setName} maxLength={80} />
        <TextField
          label="Employee ID"
          value={id}
          onChange={setId}
          maxLength={32}
          pattern="[A-Za-z0-9][A-Za-z0-9_\-]*"
          title="Use only letters, numbers, - and _"
          placeholder="EMP-001"
        />
        <div>
          <p className="mb-1.5 text-sm text-muted">Photos ({MIN_EMPLOYEE_PHOTOS} or more)</p>
          <PhotoPicker photos={photos} onChange={setPhotos} />
        </div>
        <Button type="submit" className="w-full" disabled={isSaving || missingPhotos > 0}>
          {isSaving ? 'Checking photos' : 'Save employee'}
        </Button>
      </fieldset>

      <div role="status" className={status === 'saved' ? 'mt-4' : undefined}>
        {status === 'saved' && (
          <>
            <p className="text-sm text-success">
              {savedName} was added with {result.photosAdded} photos.
            </p>
            <PhotoReport {...result} />
          </>
        )}
      </div>
      {status === 'error' && (
        <div role="alert" className="mt-4">
          <p className="text-sm text-danger">{error.message}</p>
          <PhotoReport rejected={error.rejected ?? []} />
        </div>
      )}
    </form>
  )
}

function TextField({ label, onChange, ...props }) {
  return (
    <label className="block text-sm text-muted">
      {label}
      <input
        type="text"
        required
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-9 w-full rounded border border-line-strong bg-canvas px-3 text-sm text-ink placeholder:text-subtle disabled:opacity-50"
        {...props}
      />
    </label>
  )
}
