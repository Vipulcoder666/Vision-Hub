import { ImagePlus, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import Button from '@/components/ui/Button'

/** Collects photo files. Nothing is sent until the form around it is submitted. */
export default function PhotoPicker({ photos, onChange }) {
  const inputRef = useRef(null)
  const hintId = useId()

  function handleChange(event) {
    const files = [...event.target.files]
    // Reset so choosing the same file again still fires a change event.
    event.target.value = ''
    onChange([...photos, ...files])
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        aria-label="Employee photos"
        onChange={handleChange}
        className="hidden"
      />
      <Button
        variant="secondary"
        className="w-full"
        aria-describedby={hintId}
        onClick={() => inputRef.current.click()}
      >
        <ImagePlus aria-hidden="true" className="size-4" />
        {photos.length > 0 ? 'Add more photos' : 'Choose photos'}
      </Button>
      <p id={hintId} className="mt-2 text-xs text-subtle">
        Use clear, different photos with only this person: facing the camera, then turned slightly
        left and right.
      </p>

      {photos.length > 0 && (
        <ul aria-label="Chosen photos" className="mt-3 grid grid-cols-4 gap-2">
          {photos.map((photo, index) => (
            <li key={`${photo.name}-${photo.lastModified}-${index}`} className="relative">
              <PhotoPreview photo={photo} />
              <button
                type="button"
                aria-label={`Remove ${photo.name}`}
                onClick={() => onChange(photos.filter((other) => other !== photo))}
                className="absolute top-1 right-1 grid size-6 place-items-center rounded bg-canvas/85 text-ink transition-colors hover:bg-canvas"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PhotoPreview({ photo }) {
  const imageRef = useRef(null)

  useEffect(() => {
    const url = URL.createObjectURL(photo)
    imageRef.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [photo])

  return (
    <img
      ref={imageRef}
      alt={photo.name}
      className="aspect-square w-full rounded border border-line bg-canvas object-cover text-xs"
    />
  )
}
