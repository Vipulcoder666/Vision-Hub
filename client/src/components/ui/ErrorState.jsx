import { CircleAlert } from 'lucide-react'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'

export default function ErrorState({ title, onRetry }) {
  return (
    <EmptyState
      role="alert"
      icon={CircleAlert}
      title={title}
      description="Check your connection and try again."
      action={
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      }
    />
  )
}
