import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { Job } from '../types'
import { statusColor, timeAgo } from '../utils/format'
import { Play, RotateCcw, X, Clock } from 'lucide-react'

interface JobTimelineProps {
  onCancel?: (id: string) => void
  onRetry?: (id: string) => void
}

export default function JobTimeline({ onCancel, onRetry }: JobTimelineProps) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true)
      try {
        const response = await api.get('/jobs?limit=10')
        setJobs(response.data.data || [])
      } catch {
        // Demo data
        setJobs([
          {
            id: 'job-1',
            queue_id: 'q1',
            name: 'Send Welcome Email',
            type: 'email',
            status: 'completed',
            priority: 5,
            max_retries: 3,
            retry_count: 0,
            created_at: new Date(Date.now() - 300000).toISOString(),
            updated_at: new Date().toISOString(),
            tenant_id: 'default',
          },
          {
            id: 'job-2',
            queue_id: 'q1',
            name: 'Generate Daily Report',
            type: 'report',
            status: 'running',
            priority: 10,
            max_retries: 3,
            retry_count: 0,
            worker_id: 'worker-1',
            started_at: new Date(Date.now() - 60000).toISOString(),
            created_at: new Date(Date.now() - 120000).toISOString(),
            updated_at: new Date().toISOString(),
            tenant_id: 'default',
          },
          {
            id: 'job-3',
            queue_id: 'q2',
            name: 'Process Payment Webhook',
            type: 'webhook',
            status: 'pending',
            priority: 20,
            max_retries: 5,
            retry_count: 0,
            created_at: new Date(Date.now() - 30000).toISOString(),
            updated_at: new Date().toISOString(),
            tenant_id: 'default',
          },
          {
            id: 'job-4',
            queue_id: 'q1',
            name: 'Cleanup Old Logs',
            type: 'cleanup',
            status: 'failed',
            priority: 1,
            max_retries: 3,
            retry_count: 3,
            error: 'Disk space insufficient',
            created_at: new Date(Date.now() - 600000).toISOString(),
            updated_at: new Date().toISOString(),
            tenant_id: 'default',
          },
        ])
      } finally {
        setLoading(false)
      }
    }

    fetchJobs()
    const interval = setInterval(fetchJobs, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Recent Jobs</h2>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>Auto-refreshing</span>
        </div>
      </div>

      {loading && jobs.length === 0 ? (
        <div className="text-center py-8 text-gray-500">Loading jobs...</div>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <span className={`status-badge ${statusColor(job.status)}`}>
                  {job.status}
                </span>
                <div>
                  <div className="font-medium text-sm">{job.name}</div>
                  <div className="text-xs text-gray-500">
                    {job.type} · Priority {job.priority} · {timeAgo(job.created_at)}
                  </div>
                  {job.error && (
                    <div className="text-xs text-red-600 mt-1">{job.error}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {job.status === 'pending' && (
                  <button
                    onClick={() => onCancel?.(job.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                {job.status === 'failed' && (
                  <button
                    onClick={() => onRetry?.(job.id)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
                    title="Retry"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                {job.status === 'running' && (
                  <Play className="w-4 h-4 text-blue-500 animate-pulse" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
