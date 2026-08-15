import { useState } from 'react'
import { X, Zap, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react'

interface QuickJobModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (job: {
    queue_id: string
    name: string
    type: string
    payload: Record<string, unknown>
    priority: number
    max_retries: number
  }) => Promise<void>
}

const TEMPLATES = [
  {
    name: '📧 Welcome Onboarding Email',
    type: 'email',
    priority: 8,
    payload: { to: 'alex.developer@example.com', template_id: 'welcome-v2', locale: 'en-US' }
  },
  {
    name: '⚡ AI Embedding & Indexing',
    type: 'compute',
    priority: 15,
    payload: { model: 'text-embedding-3-small', chunk_size: 512, batch_id: 'batch-8842' }
  },
  {
    name: '🔄 Stripe Webhook Dispatch',
    type: 'webhook',
    priority: 18,
    payload: { event: 'invoice.payment_succeeded', customer_id: 'cus_991823', amount: 4900 }
  },
  {
    name: '📊 Monthly Revenue Report',
    type: 'report',
    priority: 5,
    payload: { timeframe: '2026-08', format: 'pdf', recipients: ['finance@company.com'] }
  },
  {
    name: '🧹 DB Cleanup & Pruning',
    type: 'cleanup',
    priority: 3,
    payload: { older_than_days: 90, dry_run: false }
  },
]

export default function QuickJobModal({ isOpen, onClose, onSubmit }: QuickJobModalProps) {
  const [name, setName] = useState('Process Payment Webhook')
  const [type, setType] = useState('webhook')
  const [queueId, setQueueId] = useState('11111111-1111-1111-1111-111111111111')
  const [priority, setPriority] = useState(10)
  const [maxRetries, setMaxRetries] = useState(3)
  const [payloadText, setPayloadText] = useState('{\n  "event": "invoice.paid",\n  "amount": 2500\n}')
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState(false)

  if (!isOpen) return null

  const handleApplyTemplate = (tmpl: typeof TEMPLATES[0]) => {
    setName(tmpl.name)
    setType(tmpl.type)
    setPriority(tmpl.priority)
    setPayloadText(JSON.stringify(tmpl.payload, null, 2))
    setJsonError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setJsonError(null)

    let parsedPayload: Record<string, unknown> = {}
    try {
      if (payloadText.trim()) {
        parsedPayload = JSON.parse(payloadText)
      }
    } catch (err: unknown) {
      setJsonError(err instanceof Error ? err.message : 'Invalid JSON format')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        queue_id: queueId,
        name,
        type,
        payload: parsedPayload,
        priority,
        max_retries: maxRetries,
      })
      setSuccessMsg(true)
      setTimeout(() => {
        setSuccessMsg(false)
        onClose()
      }, 700)
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel w-full max-w-2xl border border-slate-700 shadow-2xl p-6 relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 shadow-lg shadow-brand-500/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Enqueue New Task
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  Instant Dispatch
                </span>
              </h2>
              <p className="text-xs text-slate-400">Push asynchronous jobs with distributed priority queue</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Template Bar */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Quick Presets
          </label>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.name}
                type="button"
                onClick={() => handleApplyTemplate(tmpl)}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-brand-600/30 hover:border-brand-500/40 text-slate-300 hover:text-white border border-slate-700/60 transition-all active:scale-95"
              >
                {tmpl.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Task Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ingest User Data"
                className="glass-input w-full text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Job Handler Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="glass-input w-full text-sm bg-dark-900 text-slate-200"
              >
                <option value="email">📧 Email Dispatcher</option>
                <option value="webhook">🔄 Webhook Caller</option>
                <option value="compute">⚡ Compute / AI Task</option>
                <option value="report">📊 PDF / Report Gen</option>
                <option value="cleanup">🧹 Storage Cleanup</option>
                <option value="custom">⚙️ Custom Runner</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Target Queue ID</label>
              <input
                type="text"
                value={queueId}
                onChange={(e) => setQueueId(e.target.value)}
                className="glass-input w-full text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Priority: <span className="text-brand-400 font-bold">{priority}</span> (1-20)
              </label>
              <input
                type="range"
                min="1"
                max="20"
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Max Retries</label>
              <input
                type="number"
                min="0"
                max="10"
                value={maxRetries}
                onChange={(e) => setMaxRetries(parseInt(e.target.value))}
                className="glass-input w-full text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300">JSON Payload</label>
              {jsonError && (
                <span className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {jsonError}
                </span>
              )}
            </div>
            <textarea
              rows={4}
              value={payloadText}
              onChange={(e) => {
                setPayloadText(e.target.value)
                setJsonError(null)
              }}
              className={`glass-input w-full font-mono text-xs ${
                jsonError ? 'border-rose-500/80 focus:ring-rose-500/50' : ''
              }`}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="btn-glass"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-gradient-primary flex items-center gap-2"
            >
              {successMsg ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 animate-bounce" />
                  <span>Enqueued!</span>
                </>
              ) : submitting ? (
                <span>Dispatching...</span>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Dispatch Task</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
