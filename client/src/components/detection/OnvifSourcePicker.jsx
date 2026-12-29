import Button from '@/components/ui/Button'
import { useCameraDiscovery } from '@/hooks/useCameraDiscovery'

export default function OnvifSourcePicker({ selectedLabel, onSelect }) {
  const { status, cameras, start, stop } = useCameraDiscovery()
  const isScanning = status === 'scanning'

  return (
    <>
      <Button variant="secondary" className="w-full" onClick={isScanning ? stop : start}>
        {isScanning ? 'Stop search' : 'Find cameras'}
      </Button>
      {cameras.length > 0 && (
        <ul aria-label="Discovered cameras" className="mt-3 space-y-1">
          {cameras.map((camera) => (
            <li key={camera.id}>
              <button
                type="button"
                aria-pressed={selectedLabel === camera.name}
                onClick={() => onSelect({ label: camera.name })}
                className="w-full rounded border border-transparent px-3 py-2 text-left text-sm transition-colors hover:bg-raised aria-pressed:border-line-strong aria-pressed:bg-raised"
              >
                {camera.name}
                <span className="block text-xs text-subtle">{camera.ipAddress}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2 text-xs text-subtle">
        {isScanning ? 'Searching for sample cameras.' : 'Demo mode. Your network is not scanned.'}
      </p>
    </>
  )
}
