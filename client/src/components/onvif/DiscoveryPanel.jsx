import { Radar, Square } from 'lucide-react'
import Button from '@/components/ui/Button'

function getStatusText(status, cameraCount) {
  const found = `${cameraCount} demo ${cameraCount === 1 ? 'camera' : 'cameras'} found`
  if (status === 'scanning') return `Searching. ${found} so far.`
  if (status === 'finished') return `${found}.`
  return 'Ready to search.'
}

export default function DiscoveryPanel({ discovery }) {
  const { status, cameras, start, stop } = discovery
  const isScanning = status === 'scanning'

  return (
    <section
      aria-label="Network discovery"
      className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-md border border-line bg-surface p-5"
    >
      <span
        aria-hidden="true"
        className={`corner-frame grid size-14 shrink-0 place-items-center transition-colors [--corner:10px] ${isScanning ? 'text-accent' : 'text-line-strong'}`}
      >
        <Radar className={`size-6 ${isScanning ? 'animate-spin text-accent' : 'text-ink'}`} strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1 basis-64">
        <p role="status" className="font-medium">
          {getStatusText(status, cameras.length)}
        </p>
        <p className="mt-1 text-sm text-muted">
          Demo mode: your network is not scanned and the cameras shown are samples. Real discovery
          needs the Python service running on your local network.
        </p>
      </div>
      {isScanning ? (
        <Button variant="secondary" onClick={stop}>
          <Square aria-hidden="true" className="size-3.5 fill-current" />
          Stop discovery
        </Button>
      ) : (
        <Button onClick={start}>
          <Radar aria-hidden="true" className="size-4" />
          {status === 'finished' ? 'Search again' : 'Start discovery'}
        </Button>
      )}
    </section>
  )
}
