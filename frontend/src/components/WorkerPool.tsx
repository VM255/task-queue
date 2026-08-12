import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { Worker } from '../types'
import { Cpu, Heart, Activity } from 'lucide-react'

export default function WorkerPool() {
  const [workers, setWorkers] = useState<Worker[]>([])

  useEffect(() => {
    const fetchWorkers = async () => {
      try {
        const response = await api.get('/workers')
        setWorkers(response.data)
      } catch {
        // Demo data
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
        ])
      }
    }

    fetchWorkers()
    const interval = setInterval(fetchWorkers, 10000)
    return () => clearInterval(interval)
  }, [])

  const statusColors: Record<string, string> = {
    idle: 'bg-green-100 text-green-800',
    busy: 'bg-blue-100 text-blue-800',
    paused: 'bg-yellow-100 text-yellow-800',
    shutdown: 'bg-gray-100 text-gray-800',
  }

  return (
    <div className="card">
      <h2 className="text-lg font-semibold mb-4">Worker Pool</h2>
      <div className="space-y-3">
        {workers.map((worker) => (
          <div key={worker.id} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
            <div className="flex items-center space-x-3">
              <div className={`w-2 h-2 rounded-full ${worker.status === 'idle' ? 'bg-green-500' : 'bg-blue-500'}`} />
              <div>
                <div className="font-medium text-sm">{worker.id}</div>
                <div className="text-xs text-gray-500">
                  {worker.hostname}:{worker.pid} · v{worker.version}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1 text-xs text-gray-500">
                <Cpu className="w-3 h-3" />
                <span>{worker.concurrency} workers</span>
              </div>
              <div className="flex items-center space-x-1 text-xs text-gray-500">
                <Heart className="w-3 h-3" />
                <span>{new Date(worker.last_heartbeat).toLocaleTimeString()}</span>
              </div>
              <span className={`status-badge ${statusColors[worker.status] || ''}`}>
                <Activity className="w-3 h-3 mr-1" />
                {worker.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
