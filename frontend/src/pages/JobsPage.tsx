import { useState } from 'react'
import { useJobs } from '../hooks/useJobs'
import { statusColor, timeAgo } from '../utils/format'
import { Plus, Search, RotateCcw, X, Code2, Eye } from 'lucide-react'
import type { Job } from '../types'
import QuickJobModal from '../components/QuickJobModal'

export default function JobsPage() {
  const { jobs, loading, total, createJob, cancelJob, retryJob, fetchJobs } = useJobs()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filter, setFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = 
      job.name.toLowerCase().includes(filter.toLowerCase()) ||
      job.type.toLowerCase().includes(filter.toLowerCase()) ||
      job.id.toLowerCase().includes(filter.toLowerCase())

    const matchesStatus = statusFilter === 'all' || job.status === statusFilter
    const matchesType = typeFilter === 'all' || job.type === typeFilter

    return matchesSearch && matchesStatus && matchesType
  })

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Task Queue Engine</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 font-mono">
              {total} Total Records
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Inspect, filter, retry and track distributed job life cycles</p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-gradient-primary flex items-center gap-2 text-xs py-2.5 px-4 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Job</span>
        </button>
      </div>

      {/* Control Bar: Search & Filters */}
      <div className="glass-panel p-4 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by job name, UUID, or type..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="glass-input w-full pl-10 text-xs"
          />
          {filter && (
            <button
              onClick={() => setFilter('')}
              className="absolute right-3 top-3 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status filter */}
          <div className="flex items-center gap-1 bg-dark-950 p-1 rounded-xl border border-slate-800 text-xs">
            {['all', 'running', 'pending', 'completed', 'failed'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-all ${
                  statusFilter === st
                    ? 'bg-brand-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Type filter dropdown */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="glass-input text-xs py-1.5 px-3 bg-dark-950 text-slate-200"
          >
            <option value="all">All Types</option>
            <option value="email">📧 Email</option>
            <option value="webhook">🔄 Webhook</option>
            <option value="compute">⚡ Compute</option>
            <option value="report">📊 Report</option>
            <option value="cleanup">🧹 Cleanup</option>
          </select>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="glass-panel border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Task Name &amp; ID</th>
                <th className="py-3.5 px-4">Handler Type</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Retries</th>
                <th className="py-3.5 px-4">Created</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading && jobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                    Loading jobs from PostgreSQL...
                  </td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                    No matching task records found.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-dark-900/80 transition-colors group">
                    <td className="py-3 px-4">
                      <span className={`status-badge ${statusColor(job.status)}`}>
                        {job.status === 'running' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                        )}
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white group-hover:text-brand-300 transition-colors">
                        {job.name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                        {job.id}
                      </div>
                      {job.error && (
                        <div className="text-[10px] text-rose-400 font-mono mt-1 truncate max-w-xs">
                          {job.error}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[11px] text-slate-300">
                        {job.type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-amber-400">
                        P{job.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-300">
                        {job.retry_count} / {job.max_retries}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {timeAgo(job.created_at)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedJob(job)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                          title="Inspect JSON Payload"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {job.status === 'failed' && (
                          <button
                            onClick={() => retryJob(job.id)}
                            className="p-1.5 rounded-lg text-cyan-400 hover:bg-cyan-500/20 transition-colors"
                            title="Retry Task"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                        {job.status === 'pending' && (
                          <button
                            onClick={() => cancelJob(job.id)}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 transition-colors"
                            title="Cancel Task"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payload Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-lg p-6 border border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-brand-400" />
                <h3 className="font-bold text-sm text-white">{selectedJob.name}</h3>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase">Status</span>
                <span className={`status-badge mt-1 ${statusColor(selectedJob.status)}`}>
                  {selectedJob.status}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase">Priority</span>
                <span className="font-mono text-amber-400 font-bold text-sm">P{selectedJob.priority}</span>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-400 mb-1">Payload JSON</span>
              <pre className="bg-dark-950 p-3 rounded-xl border border-slate-800 text-xs font-mono text-cyan-300 overflow-x-auto max-h-56">
                {JSON.stringify(selectedJob.payload || {}, null, 2)}
              </pre>
            </div>

            {selectedJob.error && (
              <div>
                <span className="block text-xs font-semibold text-rose-400 mb-1">Execution Error</span>
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 p-2.5 rounded-lg text-xs font-mono">
                  {selectedJob.error}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedJob(null)}
                className="btn-glass text-xs py-1.5 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Job Modal */}
      <QuickJobModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async (jobData) => {
          await createJob(jobData)
          fetchJobs()
        }}
      />
    </div>
  )
}
