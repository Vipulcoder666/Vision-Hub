import Brand from '@/components/navigation/Brand'
import SidebarNav from '@/components/navigation/SidebarNav'

export default function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col border-r border-line lg:flex">
      <div className="flex h-14 shrink-0 items-center border-b border-line px-5">
        <Brand />
      </div>
      <SidebarNav />
    </aside>
  )
}
