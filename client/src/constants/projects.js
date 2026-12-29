import {
  Car,
  Flame,
  HardHat,
  OctagonAlert,
  Package,
  PersonStanding,
  Radar,
  ScanFace,
} from 'lucide-react'

export const PROJECT_STATUS = {
  live: { label: 'Live', tone: 'success' },
}

export const PROJECTS = [
  {
    slug: 'human-detection',
    number: '01',
    name: 'Human Detection',
    description: 'Detect and count people in a video feed.',
    icon: PersonStanding,
    status: PROJECT_STATUS.live,
  },
  {
    slug: 'attendance',
    number: '02',
    name: 'Attendance System',
    description: 'Mark employee attendance from office CCTV cameras.',
    icon: ScanFace,
    status: PROJECT_STATUS.live,
  },
  {
    slug: 'onvif-discovery',
    number: '03',
    name: 'ONVIF Camera Discovery',
    description: 'Find the RTSP addresses of your cameras and watch them live.',
    icon: Radar,
    status: PROJECT_STATUS.live,
  },
  {
    slug: 'fire-smoke-detection',
    number: '04',
    name: 'Fire & Smoke Detection',
    description: 'Watch a feed for visible fire and smoke.',
    icon: Flame,
    status: PROJECT_STATUS.live,
  },
  {
    slug: 'safety-cap-detection',
    number: '05',
    name: 'Safety Cap Detection',
    description: 'Check whether people on site are wearing helmets.',
    icon: HardHat,
    status: PROJECT_STATUS.live,
  },
]

/** Projects in progress. They get a page when they go live. */
export const PLANNED_PROJECTS = [
  {
    name: 'Restricted Zone Alert',
    description: 'Draw an area on the picture and get an alert when somebody enters it.',
    icon: OctagonAlert,
  },
  {
    name: 'Product Counter',
    description: 'Count products as they move along a conveyor belt.',
    icon: Package,
  },
  {
    name: 'Number Plate Recognition',
    description: 'Read number plates and log vehicles at a gate.',
    icon: Car,
  },
]

export const getProject = (slug) => PROJECTS.find((project) => project.slug === slug)

export const getProjectPath = (slug) => `/projects/${slug}`
