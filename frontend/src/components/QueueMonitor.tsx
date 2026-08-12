import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { QueueStats } from '../types'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function QueueMonitor() {
  const [stats, setStats] = useState<QueueStats[]>([])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // For demo, we'll create sample data
        setStats([
          {
            queue_id: '1',
            queue_name: 'default',
            pending_count: 12,
            running_count: 3,
            completed_count: 45,
            failed_count: 2,
            avg_wait_time_ms: 150,
            avg_exec_time_ms: 2300,
            throughput_per_min: 15.5,
          },
          {
            queue_id: '2',
            queue_name: 'emails',
            pending_count: 5,
            running_count: 1,
            completed_count: 120,
            failed_count: 0,
            avg_wait_time_ms: 80,
            avg_exec_time_ms: 1200,
            throughput_per_min: 8.2,
          },
          {
            queue_id: '3',
            queue_name: 'reports',
            pending_count: 2,
            running_count: 0,
            completed_count: 8,
            failed_count: 1,
            avg_wait_time_ms: 300,
            avg_exec_time_ms: 5000,
            throughput_per_min: 2.1,
          },
        ])
      } catch (err) {
        console.error('Failed to fetch queue stats:', err)
      }
    }

    fetchStats()
    const interval = setInterval(fetchStats, 5000)
    return () => clearInterval(interval)
  }, [])

  const chartData = stats.map((s) => ({
    name: s.queue_name,
    pending: s.pending_count,
    running: s.running_count,
    completed: s.completed_count,
    failed: s.failed_count,
  }))

  return (
    <div className="card">
      <h2 className="text-lg font-semibold mb-4">Queue Monitor</h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="pending" fill="#f59e0b" />
            <Bar dataKey="running" fill="#3b82f6" />
            <Bar dataKey="completed" fill="#10b981" />
            <Bar dataKey="failed" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.queue_id} className="bg-gray-50 rounded-lg p-3">
            <div className="font-medium text-sm">{s.queue_name}</div>
            <div className="text-xs text-gray-500 mt-1">
              {s.pending_count} pending · {s.running_count} running
            </div>
            <div className="text-xs text-gray-500">
              Avg wait: {(s.avg_wait_time_ms / 1000).toFixed(1)}s
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
