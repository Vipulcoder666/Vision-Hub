import { Outlet, ScrollRestoration } from 'react-router-dom'
import Navbar from '@/components/navigation/Navbar'
import Sidebar from '@/components/navigation/Sidebar'

export default function DashboardLayout() {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main-content"
        className="sr-only z-20 rounded bg-accent px-3 py-2 text-sm font-medium text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 outline-none sm:px-6 lg:px-8"
        >
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
