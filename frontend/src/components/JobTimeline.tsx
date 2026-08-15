import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { Job } from '../types'
import { statusColor, timeAgo } from '../utils/format'
import { RotateCcw, X, Clock, Code2, Eye } from 'lucide-react'

interface JobTimelineProps {
  onCancel?: (id: string) => void
  onRetry?: (id: string) => void
}

export default function JobTimeline({ onCancel, onRetry }: JobTimelineProps) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<string>('all')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)

  const fetchJobs = async () => {
    setLoading(true)
    try {
      const response = await api.get('/jobs?limit=25')
      setJobs(response.data.data || [])
    } catch {
      // Fallback
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs()
    const interval = setInterval(fetchJobs, 4000)
    return () => clearInterval(interval)
  }, [])

  const filteredJobs = jobs.filter((job) => {
    if (filter === 'all') return true
    return job.status === filter
  })

  return (
    <div className="glass-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
            <span>Real-Time Job Execution Feed</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
              {jobs.length} in buffer
            </span>
          </h2>
          <p className="text-xs text-slate-400">Live stream of distributed task states</p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-dark-900/90 p-1 rounded-xl border border-slate-800 text-xs self-start sm:self-auto">
          {['all', 'running', 'pending', 'completed', 'failed'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                filter === st
                  ? 'bg-brand-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading && jobs.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 font-mono">
          Streaming active jobs from Postgres...
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 font-mono">
          No tasks found matching filter &quot;{filter}&quot;
        </div>
      ) : (
        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {filteredJobs.map((job) => (
            <div
              key={job.id}
              className="p-3 rounded-xl bg-dark-900/70 hover:bg-dark-900 border border-slate-800/80 hover:border-slate-700 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`status-badge shrink-0 ${statusColor(job.status)}`}>
                  {job.status === 'running' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                  )}
                  {job.status}
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-white truncate group-hover:text-brand-300 transition-colors">
                      {job.name}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                      {job.type}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 font-mono">
                    <span className="text-amber-400">P{job.priority}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3 h-3" />
                      {timeAgo(job.created_at)}
                    </span>
                    {job.worker_id && (
                      <>
                        <span>•</span>
                        <span className="text-cyan-400 truncate max-w-[120px]">{job.worker_id}</span>
                      </>
                    )}
                  </div>

                  {job.error && (
                    <div className="text-[11px] text-rose-400 mt-1 truncate max-w-md font-mono bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                      ⚠️ {job.error}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setSelectedJob(job)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  title="Inspect Payload"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>

                {job.status === 'pending' && (
                  <button
                    onClick={() => onCancel?.(job.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Cancel Task"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {job.status === 'failed' && (
                  <button
                    onClick={() => onRetry?.(job.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                    title="Retry Task"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Payload Inspection Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-lg p-5 border border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-brand-400" />
                <h3 className="font-bold text-sm text-white">{selectedJob.name}</h3>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Task ID:</span>
                <span className="font-mono text-slate-200">{selectedJob.id}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Queue ID:</span>
                <span className="font-mono text-slate-200">{selectedJob.queue_id}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Status:</span>
                <span className={`status-badge ${statusColor(selectedJob.status)}`}>
                  {selectedJob.status}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-400 mb-1">Payload JSON</span>
              <pre className="bg-dark-950 p-3 rounded-xl border border-slate-800 text-[11px] font-mono text-cyan-300 overflow-x-auto max-h-48">
                {JSON.stringify(selectedJob.payload || {}, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedJob(null)}
                className="btn-glass text-xs py-1.5 px-3"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
