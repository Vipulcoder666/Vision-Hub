import { Menu, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import Brand from '@/components/navigation/Brand'
import SidebarNav from '@/components/navigation/SidebarNav'

const ICON_BUTTON_CLASSES =
  'grid size-9 place-items-center rounded text-muted transition-colors hover:bg-raised hover:text-ink'

export default function MobileMenu() {
  const dialogRef = useRef(null)
  const close = () => dialogRef.current.close()

  // An open modal keeps the page inert even when CSS hides it, so close it at the desktop breakpoint.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    const closeOnDesktop = () => desktop.matches && dialogRef.current?.close()
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current.showModal()}
        className={ICON_BUTTON_CLASSES}
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={(event) => event.target === event.currentTarget && close()}
        className="h-dvh max-h-none w-72 max-w-[85vw] border-r border-line bg-canvas text-ink transition-transform duration-200 backdrop:bg-canvas/75 starting:open:-translate-x-full"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pr-2.5 pl-5">
            <Brand onNavigate={close} />
            <button type="button" aria-label="Close menu" onClick={close} className={ICON_BUTTON_CLASSES}>
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <SidebarNav onNavigate={close} />
        </div>
      </dialog>
    </div>
  )
}
