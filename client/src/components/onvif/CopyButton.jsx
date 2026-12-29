import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'

const FEEDBACK_MS = 2000

export default function CopyButton({ value, label }) {
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), FEEDBACK_MS)
    return () => clearTimeout(timer)
  }, [feedback])

  function handleClick() {
    navigator.clipboard.writeText(value).then(
      () => setFeedback('Copied'),
      () => setFeedback('Could not copy'),
    )
  }

  const Icon = feedback === 'Copied' ? Check : Copy

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 rounded px-2 py-1.5 font-medium text-accent transition-colors hover:bg-raised hover:text-accent-hover"
    >
      <Icon aria-hidden="true" className="size-4" />
      <span aria-live="polite">{feedback ?? 'Copy'}</span>
      <span className="sr-only"> {label}</span>
    </button>
  )
}
