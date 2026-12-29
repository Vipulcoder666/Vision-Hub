import { getServiceUrl, requestJson } from '@/services/aiService'

export const getEmployees = () => requestJson('/employees')

export const getEmployeePhotoUrl = (id) =>
  getServiceUrl(`/employees/${encodeURIComponent(id)}/photo`)

/** Both resolve to `{ photosAdded, rejected: [{ fileName, reason }], similarTo }`. */
export function addEmployee({ id, name, photos }) {
  const form = createPhotoForm(photos)
  form.append('id', id)
  form.append('name', name)
  return requestJson('/employees', { method: 'POST', body: form })
}

export const addEmployeePhotos = (id, photos) =>
  requestJson(`/employees/${encodeURIComponent(id)}/photos`, {
    method: 'POST',
    body: createPhotoForm(photos),
  })

export const deleteEmployee = (id) =>
  requestJson(`/employees/${encodeURIComponent(id)}`, { method: 'DELETE' })

function createPhotoForm(photos) {
  const form = new FormData()
  photos.forEach((photo) => form.append('photos', photo))
  return form
}
