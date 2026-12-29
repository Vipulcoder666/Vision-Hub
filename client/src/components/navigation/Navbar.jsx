import Breadcrumbs from '@/components/navigation/Breadcrumbs'
import MobileMenu from '@/components/navigation/MobileMenu'
import ServiceStatus from '@/components/navigation/ServiceStatus'

export default function Navbar() {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-line bg-canvas px-4 sm:px-6 lg:px-8">
      <MobileMenu />
      <Breadcrumbs />
      <div className="ml-auto shrink-0">
        <ServiceStatus />
      </div>
    </header>
  )
}
