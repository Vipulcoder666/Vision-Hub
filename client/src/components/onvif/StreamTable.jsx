import CopyButton from '@/components/onvif/CopyButton'
import DataTable from '@/components/ui/DataTable'
import { addLogin, getStreamDetails, getStreamName } from '@/utils/cameraStream'

/** Every RTSP address that was found. A camera usually has a main and a sub stream. */
export default function StreamTable({ cameras, onView }) {
  const rows = cameras.flatMap((camera) =>
    camera.streams.map((stream) => ({
      id: `${camera.id}-${stream.url}`,
      camera,
      stream,
      streamName: getStreamName(camera.streams, stream),
    })),
  )

  const columns = [
    {
      key: 'camera',
      header: 'Camera',
      render: ({ camera }) => (
        <>
          <span className="block max-w-56 truncate" title={camera.name}>
            {camera.name}
          </span>
          <span className="text-xs font-normal text-subtle">{camera.ipAddress}</span>
        </>
      ),
    },
    {
      key: 'stream',
      header: 'Stream',
      render: ({ stream, streamName }) => (
        <>
          {streamName}
          <span className="block text-xs text-subtle">{getStreamDetails(stream)}</span>
        </>
      ),
    },
    {
      key: 'url',
      header: 'RTSP address',
      render: ({ stream }) => (
        <span className="block max-w-88 truncate font-mono text-xs" title={stream.url}>
          {stream.url}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: ({ camera, stream, streamName }) => {
        const label = `${camera.name}, ${streamName}`
        return (
          <span className="-mr-2 flex justify-end gap-1">
            <CopyButton
              value={addLogin(stream.url, camera.login)}
              label={`RTSP address of ${label}`}
            />
            <button
              type="button"
              onClick={() => onView(camera, stream)}
              className="rounded px-2 py-1.5 font-medium text-accent transition-colors hover:bg-raised hover:text-accent-hover"
            >
              View<span className="sr-only"> {label}</span>
            </button>
          </span>
        )
      },
    },
  ]

  return <DataTable caption="RTSP addresses" columns={columns} rows={rows} />
}
