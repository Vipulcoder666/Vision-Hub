import { expect, it } from 'vitest'
import { getRtspHost } from '@/utils/videoSource'

it('returns the host without the credentials', () => {
  expect(getRtspHost(' rtsp://admin:secret@192.168.1.20:554/stream1 ')).toBe('192.168.1.20:554')
  expect(getRtspHost('rtsps://camera.local/live')).toBe('camera.local')
})

it.each(['', 'camera', 'http://192.168.1.20', 'rtsp://'])('rejects "%s"', (address) => {
  expect(getRtspHost(address)).toBeNull()
})
