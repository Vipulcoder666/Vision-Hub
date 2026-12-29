import { CircleAlert } from 'lucide-react'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'

export default function RouteErrorPage() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <title>Something went wrong | VisionHub</title>
      <EmptyState
        role="alert"
        icon={CircleAlert}
        title="Something went wrong"
        description="This page could not be displayed. Reloading usually fixes it."
        action={<Button onClick={() => window.location.reload()}>Reload page</Button>}
      />
    </main>
  )
}
