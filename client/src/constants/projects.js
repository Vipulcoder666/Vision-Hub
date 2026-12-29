import { Flame, HardHat, PersonStanding, Radar, UsersRound } from 'lucide-react'

export const PROJECT_STATUS = {
  inDevelopment: { label: 'In development', tone: 'warning' },
  demo: { label: 'Demo', tone: 'accent' },
}

export const PROJECTS = [
  {
    slug: 'human-detection',
    number: '01',
    name: 'Human Detection',
    description: 'Detect and count people in a video feed.',
    icon: PersonStanding,
    status: PROJECT_STATUS.inDevelopment,
  },
  {
    slug: 'attendance',
    number: '02',
    name: 'Attendance System',
    description: 'Review daily attendance and export reports.',
    icon: UsersRound,
    status: PROJECT_STATUS.inDevelopment,
  },
  {
    slug: 'fire-smoke-detection',
    number: '03',
    name: 'Fire & Smoke Detection',
    description: 'Watch a feed for visible fire and smoke.',
    icon: Flame,
    status: PROJECT_STATUS.inDevelopment,
  },
  {
    slug: 'safety-cap-detection',
    number: '04',
    name: 'Safety Cap Detection',
    description: 'Check whether people on site are wearing helmets.',
    icon: HardHat,
    status: PROJECT_STATUS.inDevelopment,
  },
  {
    slug: 'onvif-discovery',
    number: '05',
    name: 'ONVIF Camera Discovery',
    description: 'Find ONVIF cameras on the local network.',
    icon: Radar,
    status: PROJECT_STATUS.inDevelopment,
  },
]

export const getProject = (slug) => PROJECTS.find((project) => project.slug === slug)

export const getProjectPath = (slug) => `/projects/${slug}`
