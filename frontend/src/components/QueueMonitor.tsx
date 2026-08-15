import { useEffect, useState } from 'react'
import type { QueueStats } from '../types'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Layers } from 'lucide-react'

export default function QueueMonitor() {
  const [stats, setStats] = useState<QueueStats[]>([])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setStats([
          {
            queue_id: '1',
            queue_name: 'default',
            pending_count: 8,
            running_count: 6,
            completed_count: 52,
            failed_count: 2,
            avg_wait_time_ms: 120,
            avg_exec_time_ms: 1850,
            throughput_per_min: 24.5,
          },
          {
            queue_id: '2',
            queue_name: 'emails-fast',
            pending_count: 2,
            running_count: 4,
            completed_count: 140,
            failed_count: 1,
            avg_wait_time_ms: 60,
            avg_exec_time_ms: 350,
            throughput_per_min: 42.0,
          },
          {
            queue_id: '3',
            queue_name: 'ai-compute',
            pending_count: 4,
            running_count: 5,
            completed_count: 28,
            failed_count: 3,
            avg_wait_time_ms: 450,
            avg_exec_time_ms: 4200,
            throughput_per_min: 6.8,
          },
          {
            queue_id: '4',
            queue_name: 'webhooks',
            pending_count: 1,
            running_count: 2,
            completed_count: 85,
            failed_count: 0,
            avg_wait_time_ms: 45,
            avg_exec_time_ms: 190,
            throughput_per_min: 18.2,
          },
        ])
      } catch (err) {
        console.error('Failed to fetch queue stats:', err)
      }
    }

    fetchStats()
    const interval = setInterval(fetchStats, 6000)
    return () => clearInterval(interval)
  }, [])

  const chartData = stats.map((s) => ({
    name: s.queue_name,
    Pending: s.pending_count,
    Running: s.running_count,
    Completed: s.completed_count,
    Failed: s.failed_count,
  }))

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel p-3.5 border border-slate-700 bg-dark-900/95 text-xs shadow-2xl space-y-1.5 min-w-[150px]">
          <div className="font-bold text-white border-b border-slate-800 pb-1 flex items-center justify-between">
            <span>{label}</span>
            <span className="text-[10px] text-brand-400 font-mono">Queue</span>
          </div>
          {payload.map((entry: any) => (
            <div key={entry.name} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-bold font-mono text-white">{entry.value}</span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="glass-card flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
              <Layers className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">Queue Real-Time Telemetry</h2>
              <p className="text-xs text-slate-400">Load distribution across execution pipelines</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" /> Pending</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Running</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Done</span>
          </div>
        </div>

        {/* Chart */}
        <div className="h-56 w-full -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barSize={12} barGap={4}>
              <XAxis 
                dataKey="name" 
                stroke="#64748b" 
                fontSize={11} 
                tickLine={false} 
                axisLine={{ stroke: '#334155' }} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={11} 
                tickLine={false} 
                axisLine={{ stroke: '#334155' }} 
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Running" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Failed" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Mini Queue Cards Grid */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-800">
        {stats.map((s) => (
          <div key={s.queue_id} className="p-2.5 rounded-lg bg-dark-900/60 border border-slate-800 hover:border-slate-700 transition-colors">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-slate-200 truncate">{s.queue_name}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-400">
                {s.throughput_per_min}/m
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
              <span className="text-amber-400 font-mono font-medium">{s.pending_count} q'd</span>
              <span className="text-cyan-400 font-mono font-medium">{s.running_count} act</span>
              <span className="text-emerald-400 font-mono font-medium">{s.completed_count} ok</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
