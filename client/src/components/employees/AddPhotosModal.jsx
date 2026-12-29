import { useState } from 'react'
import PhotoPicker from '@/components/employees/PhotoPicker'
import PhotoReport from '@/components/employees/PhotoReport'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { usePhotoUpload } from '@/hooks/usePhotoUpload'
import { addEmployeePhotos } from '@/services/employeeService'

export default function AddPhotosModal({ employee, onAdded, onClose }) {
  const [photos, setPhotos] = useState([])
  const { status, result, error, run } = usePhotoUpload()
  const isSaving = status === 'saving'

  async function handleSave() {
    if (!(await run(() => addEmployeePhotos(employee.id, photos)))) return
    setPhotos([])
    onAdded()
  }

  return (
    <Modal title={`Add photos of ${employee.name}`} onClose={onClose}>
      <fieldset disabled={isSaving} className="min-w-0">
        <legend className="sr-only">Photos</legend>
        <PhotoPicker photos={photos} onChange={setPhotos} />
      </fieldset>

      <div role="status">
        {status === 'saved' && (
          <div className="mt-4">
            <p className="text-sm text-success">
              {result.photosAdded === 1 ? '1 photo was' : `${result.photosAdded} photos were`} added.
            </p>
            <PhotoReport {...result} />
          </div>
        )}
      </div>
      {status === 'error' && (
        <div role="alert" className="mt-4">
          <p className="text-sm text-danger">{error.message}</p>
          <PhotoReport rejected={error.rejected ?? []} />
        </div>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button disabled={isSaving || photos.length === 0} onClick={handleSave}>
          {isSaving ? 'Checking photos' : 'Save photos'}
        </Button>
      </div>
    </Modal>
  )
}
