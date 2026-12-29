import { useRef } from 'react'
import Button from '@/components/ui/Button'

export default function VideoUploadField({ fileName, onSelect }) {
  const inputRef = useRef(null)

  function handleChange(event) {
    const [file] = event.target.files
    // Reset so choosing the same file again still fires a change event.
    event.target.value = ''
    if (file) onSelect(file)
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        aria-label="Video file"
        onChange={handleChange}
        className="hidden"
      />
      <Button variant="secondary" className="w-full" onClick={() => inputRef.current.click()}>
        {fileName ? 'Choose another video' : 'Choose video'}
      </Button>
      <p className="mt-2 text-xs text-subtle">The video stays on this device. Nothing is uploaded.</p>
    </>
  )
}
