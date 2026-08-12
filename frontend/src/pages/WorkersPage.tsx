import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { Worker } from '../types'
import { Cpu, Heart, Activity, Pause, Play } from 'lucide-react'

export default function WorkersPage() {
  const [workers, setWorkers] = useState<Worker[]>([])

  useEffect(() => {
    const fetchWorkers = async () => {
      try {
        const response = await api.get('/workers')
        setWorkers(response.data)
      } catch {
        setWorkers([
          {
            id: 'worker-1',
            hostname: 'localhost',
            pid: 12345,
            status: 'idle',
            queue_ids: ['default', 'emails'],
            concurrency: 10,
            started_at: new Date(Date.now() - 3600000).toISOString(),
            last_heartbeat: new Date().toISOString(),
            version: '1.0.0',
            tenant_id: 'default',
          },
          {
            id: 'worker-2',
            hostname: 'worker-node-2',
            pid: 67890,
            status: 'busy',
            current_job_id: 'job-123',
            queue_ids: ['default'],
            concurrency: 5,
            started_at: new Date(Date.now() - 7200000).toISOString(),
            last_heartbeat: new Date().toISOString(),
            version: '1.0.0',
            tenant_id: 'default',
          },
          {
            id: 'worker-3',
            hostname: 'worker-node-3',
            pid: 11111,
            status: 'paused',
            queue_ids: ['reports'],
            concurrency: 3,
            started_at: new Date(Date.now() - 1800000).toISOString(),
            last_heartbeat: new Date(Date.now() - 300000).toISOString(),
            version: '1.0.0',
            tenant_id: 'default',
          },
        ])
      }
    }

    fetchWorkers()
  }, [])

  const statusConfig = {
    idle: { color: 'bg-green-500', label: 'Idle', text: 'text-green-700', bg: 'bg-green-50' },
    busy: { color: 'bg-blue-500', label: 'Busy', text: 'text-blue-700', bg: 'bg-blue-50' },
    paused: { color: 'bg-yellow-500', label: 'Paused', text: 'text-yellow-700', bg: 'bg-yellow-50' },
    shutdown: { color: 'bg-gray-500', label: 'Offline', text: 'text-gray-700', bg: 'bg-gray-50' },
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Workers</h1>
        <p className="text-gray-500 mt-1">Manage your worker pool</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workers.map((worker) => {
          const config = statusConfig[worker.status] || statusConfig.shutdown
          return (
            <div key={worker.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${config.color}`} />
                  <div>
                    <div className="font-semibold">{worker.id}</div>
                    <div className="text-xs text-gray-500">{worker.hostname}:{worker.pid}</div>
                  </div>
                </div>
                <span className={`status-badge ${config.bg} ${config.text}`}>
                  {config.label}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <Cpu className="w-4 h-4" />
                    <span>Concurrency</span>
                  </div>
                  <span className="font-medium">{worker.concurrency}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <Activity className="w-4 h-4" />
                    <span>Queues</span>
                  </div>
                  <div className="flex space-x-1">
                    {worker.queue_ids.map((q) => (
                      <span key={q} className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                        {q}
                      </span>
                    ))}
                  </div>
                </div>

                {worker.current_job_id && (
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2 text-gray-600">
                      <Play className="w-4 h-4" />
                      <span>Current Job</span>
                    </div>
                    <span className="font-medium text-xs">{worker.current_job_id}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <Heart className="w-4 h-4" />
                    <span>Last Heartbeat</span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {new Date(worker.last_heartbeat).toLocaleTimeString()}
                  </span>
                </div>

                <div className="text-xs text-gray-500">
                  Version {worker.version} · Started {new Date(worker.started_at).toLocaleDateString()}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100 flex space-x-2">
                <button className="flex-1 btn-secondary text-sm py-1.5 flex items-center justify-center space-x-1">
                  <Pause className="w-3 h-3" />
                  <span>Pause</span>
                </button>
                <button className="flex-1 btn-primary text-sm py-1.5">Restart</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
