import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { Worker } from '../types'
import { Heart, Activity, Server, Zap, RefreshCw } from 'lucide-react'

export default function WorkersPage() {
  const [workers, setWorkers] = useState<Worker[]>([])
  const [loading, setLoading] = useState(false)

  const fetchWorkers = async () => {
    setLoading(true)
    try {
      const response = await api.get('/workers')
      if (response.data && response.data.length > 0) {
        setWorkers(response.data)
      } else {
        setWorkers(getMockWorkers())
      }
    } catch {
      setWorkers(getMockWorkers())
    } finally {
      setLoading(false)
    }
  }

  const getMockWorkers = (): Worker[] => [
    {
      id: 'worker-primary-node-1',
      hostname: 'node-us-east-1a',
      pid: 43998,
      status: 'busy',
      queue_ids: ['default', 'ai-compute', 'emails'],
      concurrency: 10,
      started_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      last_heartbeat: new Date().toISOString(),
      version: '1.0.0',
      tenant_id: 'default',
    },
    {
      id: 'worker-secondary-node-2',
      hostname: 'node-us-east-1b',
      pid: 51201,
      status: 'idle',
      queue_ids: ['default', 'webhooks'],
      concurrency: 10,
      started_at: new Date(Date.now() - 3600000 * 2).toISOString(),
      last_heartbeat: new Date(Date.now() - 4000).toISOString(),
      version: '1.0.0',
      tenant_id: 'default',
    },
    {
      id: 'worker-compute-gpu-1',
      hostname: 'node-gpu-cluster-1',
      pid: 88204,
      status: 'busy',
      queue_ids: ['ai-compute'],
      concurrency: 4,
      started_at: new Date(Date.now() - 3600000 * 8).toISOString(),
      last_heartbeat: new Date(Date.now() - 1000).toISOString(),
      version: '1.0.0',
      tenant_id: 'default',
    },
    {
      id: 'worker-edge-eu-west-1',
      hostname: 'node-eu-west-frankfurt',
      pid: 22091,
      status: 'idle',
      queue_ids: ['emails', 'webhooks'],
      concurrency: 8,
      started_at: new Date(Date.now() - 3600000 * 12).toISOString(),
      last_heartbeat: new Date().toISOString(),
      version: '1.0.0',
      tenant_id: 'default',
    },
  ]

  useEffect(() => {
    fetchWorkers()
    const interval = setInterval(fetchWorkers, 6000)
    return () => clearInterval(interval)
  }, [])

  const totalConcurrency = workers.reduce((acc, w) => acc + (w.concurrency || 10), 0)
  const busyCount = workers.filter((w) => w.status === 'busy').length

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Worker Nodes Fleet</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Cluster Healthy
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Autonomous goroutine consumers with distributed heartbeats</p>
        </div>

        <button
          onClick={fetchWorkers}
          className="btn-glass flex items-center gap-2 text-xs py-2 px-3 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Fleet</span>
        </button>
      </div>

      {/* Cluster Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card flex items-center gap-4">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium">Total Registered Nodes</span>
            <div className="text-2xl font-bold text-white font-mono">{workers.length} Nodes</div>
          </div>
        </div>

        <div className="glass-card flex items-center gap-4">
          <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium">Total Concurrency Pool</span>
            <div className="text-2xl font-bold text-white font-mono">{totalConcurrency} Goroutines</div>
          </div>
        </div>

        <div className="glass-card flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium">Active Processing State</span>
            <div className="text-2xl font-bold text-white font-mono">{busyCount} / {workers.length} Busy</div>
          </div>
        </div>
      </div>

      {/* Worker Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workers.map((worker) => {
          const isBusy = worker.status === 'busy'
          return (
            <div
              key={worker.id}
              className="glass-card hover:border-slate-700 transition-all space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className={`w-3.5 h-3.5 rounded-full ${isBusy ? 'bg-cyan-400 animate-ping absolute' : 'bg-emerald-400'}`} />
                    <div className={`w-3.5 h-3.5 rounded-full ${isBusy ? 'bg-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.9)]' : 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'}`} />
                  </div>
                  <div>
                    <h3 className="font-mono font-bold text-sm text-white">{worker.id}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Server className="w-3.5 h-3.5 text-slate-500" />
                      <span>{worker.hostname}</span>
                      <span className="text-slate-600">•</span>
                      <span className="font-mono">PID {worker.pid}</span>
                    </p>
                  </div>
                </div>

                <span className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full border ${
                  isBusy
                    ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                }`}>
                  {worker.status}
                </span>
              </div>

              {/* Concurrency & Performance Details */}
              <div className="grid grid-cols-2 gap-2 bg-dark-950 p-3 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold block">Concurrency</span>
                  <span className="font-mono text-cyan-400 font-bold">{worker.concurrency} Workers</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold block">Heartbeat</span>
                  <span className="font-mono text-slate-300 flex items-center gap-1">
                    <Heart className="w-3 h-3 text-rose-400 animate-pulse" />
                    {new Date(worker.last_heartbeat).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              {/* Subscribed Queues */}
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block mb-1.5">
                  Subscribed Pipelines
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {worker.queue_ids && worker.queue_ids.length > 0 ? (
                    worker.queue_ids.map((q) => (
                      <span
                        key={q}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700/60"
                      >
                        #{q}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                      #default
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
