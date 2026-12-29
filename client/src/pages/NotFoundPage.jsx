import { ScanEye } from 'lucide-react'
import { Link } from 'react-router-dom'
import EmptyState from '@/components/ui/EmptyState'

export default function NotFoundPage() {
  return (
    <>
      <title>Page not found | VisionHub</title>
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        icon={ScanEye}
        title="Page not found"
        description="The address may be wrong, or the page may have moved."
        action={
          <Link to="/" className="text-sm font-medium text-accent hover:text-accent-hover">
            Go to dashboard
          </Link>
        }
      />
    </>
  )
}
