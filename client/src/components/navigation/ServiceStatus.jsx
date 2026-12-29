import { useEffect, useState } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import { isAiServiceOnline } from '@/services/aiService'

const CHECK_INTERVAL_MS = 15_000

export default function ServiceStatus() {
  const [isOnline, setIsOnline] = useState(null)

  useEffect(() => {
    let isStale = false

    async function check() {
      if (document.hidden) return
      const nextIsOnline = await isAiServiceOnline()
      if (!isStale) setIsOnline(nextIsOnline)
    }

    check()
    const timer = setInterval(check, CHECK_INTERVAL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      isStale = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  if (isOnline === null) return null
  return isOnline ? (
    <StatusBadge tone="success">AI service online</StatusBadge>
  ) : (
    <StatusBadge>AI service offline</StatusBadge>
  )
}
