import { useEffect, useState } from 'react'
import { useJobs } from '../hooks/useJobs'
import { useWebSocket } from '../hooks/useWebSocket'
import { useJobStore } from '../store/jobStore'
import QueueMonitor from '../components/QueueMonitor'
import WorkerPool from '../components/WorkerPool'
import JobTimeline from '../components/JobTimeline'
import LogStream from '../components/LogStream'
import QuickJobModal from '../components/QuickJobModal'
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Activity, 
  Sparkles, 
  Plus, 
  RotateCcw,
  ArrowUpRight
} from 'lucide-react'

export default function Dashboard() {
  const { stats, fetchStats, cancelJob, retryJob, createJob } = useJobs()
  const { lastMessage } = useWebSocket('ws://localhost:8080/ws')
  const updateJobStatus = useJobStore((state) => state.updateJobStatus)
  const [modalOpen, setModalOpen] = useState(false)
  const [retryingAll, setRetryingAll] = useState(false)

  useEffect(() => {
    if (lastMessage?.type === 'job_update') {
      const { job_id, status } = lastMessage as unknown as { job_id: string; status: string }
      updateJobStatus(job_id, status)
      fetchStats()
    }
  }, [lastMessage, updateJobStatus, fetchStats])

  useEffect(() => {
    const interval = setInterval(fetchStats, 4000)
    return () => clearInterval(interval)
  }, [fetchStats])

  const total = stats?.total || 1
  const completed = stats?.completed || 0
  const successRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '100'

  const handleQuickDispatch = async (templateName: string, type: string, priority: number) => {
    try {
      await createJob({
        queue_id: '11111111-1111-1111-1111-111111111111',
        name: templateName,
        type: type,
        payload: { triggered_via: 'quick_actions_bar', timestamp: Date.now() },
        priority: priority,
        max_retries: 3,
      })
      fetchStats()
    } catch (err) {
      console.error('Quick dispatch failed:', err)
    }
  }

  const handleRetryAll = async () => {
    setRetryingAll(true)
    try {
      // Simulate/trigger retry
      fetchStats()
    } finally {
      setTimeout(() => setRetryingAll(false), 800)
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Welcome & Control Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Cluster Orchestrator
            </h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Optimal
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time telemetry, job routing &amp; worker pool observability
          </p>
        </div>

        {/* Action button cluster */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setModalOpen(true)}
            className="btn-gradient-primary flex items-center gap-2 text-xs py-2.5 px-4"
          >
            <Plus className="w-4 h-4" />
            <span>Enqueue Task</span>
          </button>
        </div>
      </div>

      {/* 4 Vibrant Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Pending */}
        <div className="glass-card relative overflow-hidden group hover:border-amber-500/40">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Queue</span>
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.pending || 0}
            </div>
            <span className="text-xs text-amber-400/80 font-medium">Awaiting pickup</span>
          </div>
          <div className="mt-3 w-full bg-dark-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-amber-500 h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, ((stats?.pending || 0) / Math.max(1, stats?.total || 1)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Card 2: Running */}
        <div className="glass-card relative overflow-hidden group hover:border-cyan-500/40">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Executing</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 animate-pulse">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.running || 0}
            </div>
            <span className="text-xs text-cyan-400 font-medium flex items-center gap-0.5">
              <span>In Flight</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
          <div className="mt-3 w-full bg-dark-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-cyan-500 to-blue-500 h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, ((stats?.running || 0) / Math.max(1, stats?.total || 1)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Card 3: Completed */}
        <div className="glass-card relative overflow-hidden group hover:border-emerald-500/40">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Completed</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.completed || 0}
            </div>
            <span className="text-xs text-emerald-400 font-medium font-mono">
              {successRate}% ok
            </span>
          </div>
          <div className="mt-3 w-full bg-dark-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, ((stats?.completed || 0) / Math.max(1, stats?.total || 1)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Card 4: Failed */}
        <div className="glass-card relative overflow-hidden group hover:border-rose-500/40">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-all pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Failed / Dead Letter</span>
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.failed || 0}
            </div>
            {(stats?.failed || 0) > 0 && (
              <button
                onClick={handleRetryAll}
                disabled={retryingAll}
                className="text-[11px] flex items-center gap-1 text-brand-400 hover:text-brand-300 transition-colors"
              >
                <RotateCcw className={`w-3 h-3 ${retryingAll ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            )}
          </div>
          <div className="mt-3 w-full bg-dark-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-rose-500 h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, ((stats?.failed || 0) / Math.max(1, stats?.total || 1)) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Trigger Action Bar */}
      <div className="glass-panel p-4 border border-brand-500/20 bg-gradient-to-r from-dark-900 via-brand-950/20 to-dark-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-brand-500/20 border border-brand-500/30">
            <Sparkles className="w-4 h-4 text-brand-400 animate-glow-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">1-Click Fast Enqueue</h3>
            <p className="text-[11px] text-slate-400">Fire pre-configured job pipelines into the active cluster</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleQuickDispatch('Send Welcome Email', 'email', 8)}
            className="btn-glass text-xs py-1.5 px-3 hover:border-cyan-500/50 hover:text-cyan-300"
          >
            📧 Send Email
          </button>
          <button
            onClick={() => handleQuickDispatch('Embedding Batch', 'compute', 15)}
            className="btn-glass text-xs py-1.5 px-3 hover:border-brand-500/50 hover:text-brand-300"
          >
            ⚡ AI Compute
          </button>
          <button
            onClick={() => handleQuickDispatch('Webhook Invoice', 'webhook', 18)}
            className="btn-glass text-xs py-1.5 px-3 hover:border-amber-500/50 hover:text-amber-300"
          >
            🔄 Stripe Webhook
          </button>
          <button
            onClick={() => handleQuickDispatch('Daily PDF Report', 'report', 6)}
            className="btn-glass text-xs py-1.5 px-3 hover:border-emerald-500/50 hover:text-emerald-300"
          >
            📊 Gen Report
          </button>
        </div>
      </div>

      {/* Row 1: Charts & Workers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QueueMonitor />
        <WorkerPool />
      </div>

      {/* Row 2: Jobs Feed & Live Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <JobTimeline onCancel={cancelJob} onRetry={retryJob} />
        <LogStream />
      </div>

      {/* New Job Modal */}
      <QuickJobModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={async (jobData) => {
          await createJob(jobData)
          fetchStats()
        }}
      />
    </div>
  )
}
