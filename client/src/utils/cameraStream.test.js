import { describe, expect, it } from 'vitest'
import { addLogin, listCameras, mergeDevices, pickStream } from '@/utils/cameraStream'

const login = { username: 'admin', password: 'one' }
const camera = (id) => ({ id, name: id, streams: [{ url: `rtsp://${id}`, width: 1920 }] })
const device = (id, status = 'available') => ({
  id,
  ipAddress: id,
  status,
  cameras: status === 'available' ? [camera(id)] : [],
})

describe('addLogin', () => {
  it('encodes characters that would break the address', () => {
    expect(addLogin('rtsp://10.0.0.5:554/a?b=1', { username: 'admin', password: 'p@s$&s/1' })).toBe(
      'rtsp://admin:p%40s%24%26s%2F1@10.0.0.5:554/a?b=1',
    )
  })

  it('leaves the address alone without a user name', () => {
    expect(addLogin('rtsp://10.0.0.5/a', { username: '', password: '' })).toBe('rtsp://10.0.0.5/a')
  })
})

describe('pickStream', () => {
  const streams = [{ width: 2560 }, { width: 1280 }, { width: 640 }]

  it('uses the smallest stream with enough detail', () => {
    expect(pickStream(streams, 640).width).toBe(640)
    expect(pickStream(streams, 700).width).toBe(1280)
  })

  it('falls back to the largest stream', () => {
    expect(pickStream(streams, 4000).width).toBe(2560)
    expect(pickStream([{ width: 0 }], 640).width).toBe(0)
  })
})

describe('mergeDevices', () => {
  it('keeps cameras that worked with an earlier login', () => {
    const second = { username: 'admin', password: 'two' }
    const first = mergeDevices([], [device('A'), device('B', 'loginRequired')], login)
    const merged = mergeDevices(first, [device('A', 'loginRequired'), device('B')], second)

    expect(merged.map((item) => [item.id, item.status, item.login.password])).toEqual([
      ['A', 'available', 'one'],
      ['B', 'available', 'two'],
    ])
    expect(listCameras(merged).map((item) => item.id)).toEqual(['A', 'B'])
  })
})
