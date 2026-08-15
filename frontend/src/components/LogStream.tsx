import { useEffect, useRef, useState } from 'react'
import { useWebSocket } from '../hooks/useWebSocket'
import { Terminal, Wifi, WifiOff, Trash2, Pause, Play, Search } from 'lucide-react'

interface LogEntry {
  id: string
  timestamp: string
  level: 'info' | 'warn' | 'error' | 'success' | 'debug'
  message: string
  source?: string
}

export default function LogStream() {
  const { lastMessage, status } = useWebSocket('ws://localhost:8080/ws')
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date(Date.now() - 25000).toISOString(),
      level: 'info',
      message: 'Postgres connection pool established with max_conns=25',
      source: 'db.pgx',
    },
    {
      id: 'init-2',
      timestamp: new Date(Date.now() - 20000).toISOString(),
      level: 'success',
      message: 'Worker pool online: 10 worker goroutines listening on queues [default, ai-compute]',
      source: 'worker.pool',
    },
    {
      id: 'init-3',
      timestamp: new Date(Date.now() - 15000).toISOString(),
      level: 'info',
      message: 'gRPC server bound to :50051 (reflection active)',
      source: 'server.grpc',
    },
  ])
  const [autoScroll, setAutoScroll] = useState(true)
  const [search, setSearch] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (lastMessage) {
      const isJob = lastMessage.type === 'job_update'
      const statusStr = String(lastMessage.status || '')
      let lvl: LogEntry['level'] = 'info'
      if (statusStr === 'failed') lvl = 'error'
      if (statusStr === 'completed') lvl = 'success'
      if (statusStr === 'running') lvl = 'info'

      const entry: LogEntry = {
        id: Math.random().toString(36).substring(7),
        timestamp: new Date().toISOString(),
        level: lvl,
        message: isJob 
          ? `Job ${lastMessage.job_id} transitioned -> ${statusStr.toUpperCase()}`
          : JSON.stringify(lastMessage),
        source: isJob ? 'scheduler' : 'websocket',
      }
      setLogs((prev) => [...prev.slice(-150), entry])
    }
  }, [lastMessage])

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs, autoScroll])

  const filteredLogs = logs.filter((l) =>
    l.message.toLowerCase().includes(search.toLowerCase()) ||
    (l.source && l.source.toLowerCase().includes(search.toLowerCase()))
  )

  const levelBadges: Record<string, { bg: string; text: string }> = {
    info: { bg: 'bg-cyan-500/10 border-cyan-500/30', text: 'text-cyan-400' },
    success: { bg: 'bg-emerald-500/10 border-emerald-500/30', text: 'text-emerald-400' },
    warn: { bg: 'bg-amber-500/10 border-amber-500/30', text: 'text-amber-400' },
    error: { bg: 'bg-rose-500/10 border-rose-500/30', text: 'text-rose-400' },
    debug: { bg: 'bg-slate-500/10 border-slate-500/30', text: 'text-slate-400' },
  }

  return (
    <div className="glass-card flex flex-col justify-between">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-brand-500/10 border border-brand-500/20">
              <Terminal className="w-4 h-4 text-brand-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">Live Event Stream</h2>
              <p className="text-xs text-slate-400">WebSocket pub/sub engine logs</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3 h-3 text-slate-500 absolute left-2 top-2" />
              <input
                type="text"
                placeholder="Filter logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-dark-900/90 border border-slate-800 rounded-lg pl-6 pr-2 py-1 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 w-28 sm:w-36"
              />
            </div>

            {/* Auto-scroll toggle */}
            <button
              onClick={() => setAutoScroll(!autoScroll)}
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                autoScroll
                  ? 'bg-brand-500/20 text-brand-300 border-brand-500/30'
                  : 'bg-slate-800/60 text-slate-400 border-slate-700'
              }`}
              title={autoScroll ? 'Pause auto-scroll' : 'Resume auto-scroll'}
            >
              {autoScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            {/* Clear logs */}
            <button
              onClick={() => setLogs([])}
              className="p-1.5 rounded-lg bg-slate-800/60 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-slate-700/60 transition-colors"
              title="Clear logs"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Terminal Screen */}
        <div
          ref={scrollRef}
          className="h-64 overflow-y-auto bg-dark-950/90 rounded-xl p-3.5 font-mono text-[11px] border border-slate-800/90 shadow-inner space-y-1.5"
        >
          {filteredLogs.length === 0 ? (
            <div className="text-slate-600 text-center py-12">No event records found</div>
          ) : (
            filteredLogs.map((log) => {
              const badge = levelBadges[log.level] || levelBadges.info
              return (
                <div key={log.id} className="flex items-start gap-2 hover:bg-slate-900/40 p-0.5 rounded leading-relaxed">
                  <span className="text-slate-500 shrink-0 select-none">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-bold border shrink-0 ${badge.bg} ${badge.text}`}>
                    {log.level}
                  </span>
                  {log.source && (
                    <span className="text-brand-400 font-semibold shrink-0">
                      [{log.source}]
                    </span>
                  )}
                  <span className="text-slate-300 break-all">{log.message}</span>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <div className="flex items-center gap-1.5">
          {status === 'connected' ? (
            <Wifi className="w-3 h-3 text-emerald-400" />
          ) : (
            <WifiOff className="w-3 h-3 text-rose-400" />
          )}
          <span className={status === 'connected' ? 'text-emerald-400' : 'text-rose-400'}>
            WS Socket: {status}
          </span>
        </div>
        <span>Buffer: {logs.length}/150 lines</span>
      </div>
    </div>
  )
}
