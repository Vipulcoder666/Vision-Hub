export const mockCameras = [
  { id: 'cam-1', name: 'Main Entrance', ipAddress: '192.168.1.21', port: 80, manufacturer: 'Northlens', model: 'NL-D204', firmware: '3.2.1', macAddress: '00:00:5E:00:53:21', resolution: '1920 × 1080', status: 'available' },
  { id: 'cam-2', name: 'Loading Bay', ipAddress: '192.168.1.24', port: 80, manufacturer: 'Northlens', model: 'NL-B410', firmware: '3.1.8', macAddress: '00:00:5E:00:53:24', resolution: '2560 × 1440', status: 'available' },
  { id: 'cam-3', name: 'Warehouse B', ipAddress: '192.168.1.37', port: 8000, manufacturer: 'Optaview', model: 'OV-220', firmware: null, macAddress: '00:00:5E:00:53:37', resolution: null, status: 'loginRequired' },
  { id: 'cam-4', name: 'Reception', ipAddress: '192.168.1.42', port: 8080, manufacturer: 'Optaview', model: 'OV-105', firmware: '1.9.0', macAddress: '00:00:5E:00:53:42', resolution: '1280 × 720', status: 'unreachable' },
]

export const mockScans = [
  { id: 'scan-2', hoursAgo: 25, durationSeconds: 8, camerasFound: 4, isComplete: true },
  { id: 'scan-1', hoursAgo: 97, durationSeconds: 3, camerasFound: 1, isComplete: false },
]
