import { formatDistanceToNow, format } from 'date-fns'

export function formatDate(date?: string | null): string {
  if (!date || date === '0001-01-01T00:00:00Z') return '—'
  try {
    return format(new Date(date), 'MMM d, HH:mm:ss')
  } catch {
    return String(date)
  }
}

export function timeAgo(date?: string | null): string {
  if (!date || date === '0001-01-01T00:00:00Z') return 'just now'
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  } catch {
    return 'recently'
  }
}

export function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return '0ms'
  if (ms < 1000) return `${Math.round(ms)}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`
  return `${(ms / 60000).toFixed(1)}m`
}

export function statusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: 'status-pending',
    running: 'status-running',
    completed: 'status-completed',
    failed: 'status-failed',
    cancelled: 'status-cancelled',
    retrying: 'status-pending',
    dead_letter: 'status-dead_letter',
  }
  return colors[status] || 'status-cancelled'
}
