import { Cctv, Radar, Upload, Webcam } from 'lucide-react'

export const VIDEO_SOURCES = [
  { type: 'webcam', label: 'Webcam', icon: Webcam },
  { type: 'cctv', label: 'CCTV / IP camera', icon: Cctv },
  { type: 'upload', label: 'Upload video', icon: Upload },
  { type: 'onvif', label: 'ONVIF discovery', icon: Radar },
]
