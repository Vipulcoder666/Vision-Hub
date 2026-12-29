import { Network, Radar, Square } from 'lucide-react'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import TextField from '@/components/ui/TextField'

export default function ScanForm({ discovery }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [address, setAddress] = useState('')
  const { status, error, start, stop } = discovery
  const isScanning = status === 'scanning'

  function handleSubmit(event) {
    event.preventDefault()
    start({ username: username.trim(), password, address: address.trim() })
  }

  return (
    <section
      aria-label="Network discovery"
      className="rounded-md border border-line bg-surface p-5"
    >
      <p className="flex items-start gap-3">
        <Network aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.75} />
        <span>
          <span className="font-medium">
            Connect this computer to the same network as your cameras.
          </span>
          <span className="mt-1 block text-sm text-muted">
            Then enter the login of your cameras. It is kept only until you reload this page.
          </span>
        </span>
      </p>

      <form onSubmit={handleSubmit} className="mt-5">
        <fieldset disabled={isScanning} className="grid min-w-0 gap-4 md:grid-cols-3">
          <legend className="sr-only">Camera login</legend>
          <TextField
            label="Camera ID (user name)"
            value={username}
            onChange={setUsername}
            maxLength={64}
            placeholder="admin"
          />
          <TextField
            label="Camera password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            maxLength={128}
          />
          <TextField
            label="Camera IP address (optional)"
            value={address}
            onChange={setAddress}
            maxLength={32}
            placeholder="192.168.1.20"
            hint="Leave empty to search the whole network."
          />
        </fieldset>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          {isScanning ? (
            // The key keeps React from reusing the submit button, which would start another scan.
            <Button key="stop" variant="secondary" onClick={stop}>
              <Square aria-hidden="true" className="size-3.5 fill-current" />
              Stop ONVIF
            </Button>
          ) : (
            <Button key="start" type="submit">
              <Radar aria-hidden="true" className="size-4" />
              Start ONVIF
            </Button>
          )}
          <p role="status" className="text-sm text-muted">
            {isScanning && 'Searching for cameras. This takes a few seconds.'}
          </p>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  )
}
