import { useState } from 'react'
import Button from '@/components/ui/Button'
import { getRtspHost } from '@/utils/videoSource'

export default function CctvSourceForm({ onSubmit }) {
  const [address, setAddress] = useState('')
  const [isInvalid, setIsInvalid] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    const host = getRtspHost(address)
    setIsInvalid(!host)
    if (host) onSubmit({ label: host, url: address.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="rtsp-address" className="text-sm text-muted">
        RTSP address
      </label>
      <input
        id="rtsp-address"
        type="text"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        value={address}
        onChange={(event) => {
          setAddress(event.target.value)
          setIsInvalid(false)
        }}
        placeholder="rtsp://192.168.1.20:554/stream1"
        aria-invalid={isInvalid}
        aria-describedby={isInvalid ? 'rtsp-address-error' : undefined}
        className="mt-1.5 h-9 w-full rounded border border-line-strong bg-canvas px-3 font-mono text-xs placeholder:text-subtle disabled:opacity-50 aria-invalid:border-danger"
      />
      {isInvalid && (
        <p id="rtsp-address-error" role="alert" className="mt-1.5 text-sm text-danger">
          Enter an address that starts with rtsp:// and includes the camera's IP or host name.
        </p>
      )}
      <Button type="submit" variant="secondary" className="mt-3 w-full">
        Use this address
      </Button>
    </form>
  )
}
