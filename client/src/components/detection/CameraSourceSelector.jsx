import CctvSourceForm from '@/components/detection/CctvSourceForm'
import OnvifSourcePicker from '@/components/detection/OnvifSourcePicker'
import VideoUploadField from '@/components/detection/VideoUploadField'
import Button from '@/components/ui/Button'
import { VIDEO_SOURCES } from '@/constants/videoSources'

export default function CameraSourceSelector({ videoSource, minStreamWidth, disabled }) {
  const { type: selectedType, source, error, isConnecting } = videoSource

  return (
    <fieldset disabled={disabled} className="min-w-0 rounded-md border border-line bg-surface p-5">
      <legend className="sr-only">Video source</legend>
      <p aria-hidden="true" className="font-medium">
        Video source
      </p>

      <div className="mt-3 space-y-1">
        {VIDEO_SOURCES.map(({ type, label, icon: Icon }) => (
          <label
            key={type}
            className="flex h-10 cursor-pointer items-center gap-3 rounded border border-transparent px-3 text-sm text-muted transition-colors not-has-disabled:hover:text-ink has-checked:border-line-strong has-checked:bg-raised has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-accent has-disabled:cursor-not-allowed has-disabled:opacity-60"
          >
            <input
              type="radio"
              name="video-source"
              value={type}
              checked={selectedType === type}
              onChange={() => videoSource.changeType(type)}
              className="peer sr-only"
            />
            <Icon aria-hidden="true" className="size-4 peer-checked:text-accent" strokeWidth={1.75} />
            {label}
          </label>
        ))}
      </div>

      <div className="mt-4 border-t border-line pt-4">
        {selectedType === 'webcam' &&
          (source ? (
            <Button variant="secondary" className="w-full" onClick={() => videoSource.clear()}>
              Turn off camera
            </Button>
          ) : (
            <Button
              variant="secondary"
              className="w-full"
              disabled={isConnecting}
              onClick={videoSource.connectWebcam}
            >
              {isConnecting ? 'Waiting for camera' : 'Turn on camera'}
            </Button>
          ))}
        {selectedType === 'cctv' && <CctvSourceForm onSubmit={videoSource.selectCctv} />}
        {selectedType === 'upload' && (
          <VideoUploadField fileName={source?.label} onSelect={videoSource.selectFile} />
        )}

        {selectedType === 'onvif' && (
          <OnvifSourcePicker
            selectedUrl={source?.url}
            minStreamWidth={minStreamWidth}
            onSelect={videoSource.selectCctv}
          />
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
        {disabled && (
          <p className="mt-3 text-xs text-subtle">Stop the session to change the source.</p>
        )}
      </div>
    </fieldset>
  )
}
