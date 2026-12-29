import { createBrowserRouter } from 'react-router-dom'
import DashboardLayout from '@/layouts/DashboardLayout'
import AttendancePage from '@/pages/AttendancePage'
import DashboardPage from '@/pages/DashboardPage'
import EmployeesPage from '@/pages/EmployeesPage'
import FireSmokePage from '@/pages/FireSmokePage'
import HumanDetectionPage from '@/pages/HumanDetectionPage'
import NotFoundPage from '@/pages/NotFoundPage'
import OnvifDiscoveryPage from '@/pages/OnvifDiscoveryPage'
import RouteErrorPage from '@/pages/RouteErrorPage'
import SafetyCapPage from '@/pages/SafetyCapPage'

export const router = createBrowserRouter([
  {
    element: <DashboardLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'projects/human-detection', element: <HumanDetectionPage /> },
      { path: 'projects/attendance', element: <AttendancePage /> },
      { path: 'projects/attendance/employees', element: <EmployeesPage /> },
      { path: 'projects/fire-smoke-detection', element: <FireSmokePage /> },
      { path: 'projects/safety-cap-detection', element: <SafetyCapPage /> },
      { path: 'projects/onvif-discovery', element: <OnvifDiscoveryPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
