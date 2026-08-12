import { useEffect } from 'react'
import { useJobs } from '../hooks/useJobs'
import { useWebSocket } from '../hooks/useWebSocket'
import { useJobStore } from '../store/jobStore'
import QueueMonitor from '../components/QueueMonitor'
import WorkerPool from '../components/WorkerPool'
import JobTimeline from '../components/JobTimeline'
import LogStream from '../components/LogStream'
import { BarChart3, CheckCircle, Clock, AlertTriangle, Activity } from 'lucide-react'

export default function Dashboard() {
  const { stats, fetchStats, cancelJob, retryJob } = useJobs()
  const { lastMessage } = useWebSocket('ws://localhost:8080/ws')
  const updateJobStatus = useJobStore((state) => state.updateJobStatus)

  useEffect(() => {
    if (lastMessage?.type === 'job_update') {
      const { job_id, status } = lastMessage as { job_id: string; status: string }
      updateJobStatus(job_id, status)
    }
  }, [lastMessage, updateJobStatus])

  useEffect(() => {
    const interval = setInterval(fetchStats, 5000)
    return () => clearInterval(interval)
  }, [fetchStats])

  const statCards = [
    {
      title: 'Pending',
      value: stats?.pending || 0,
      icon: Clock,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
    },
    {
      title: 'Running',
      value: stats?.running || 0,
      icon: Activity,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Completed',
      value: stats?.completed || 0,
      icon: CheckCircle,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'Failed',
      value: stats?.failed || 0,
      icon: AlertTriangle,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Real-time overview of your task queue</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.title} className="card flex items-center space-x-4">
              <div className={`p-3 rounded-lg ${card.bg}`}>
                <Icon className={`w-6 h-6 ${card.color}`} />
              </div>
              <div>
                <div className="text-2xl font-bold">{card.value}</div>
                <div className="text-sm text-gray-500">{card.title}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts & Workers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QueueMonitor />
        <WorkerPool />
      </div>

      {/* Jobs & Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <JobTimeline onCancel={cancelJob} onRetry={retryJob} />
        <LogStream />
      </div>
    </div>
  )
}
