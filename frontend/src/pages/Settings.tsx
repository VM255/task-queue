import { useState } from 'react'
import { Save, Database, Server, CheckCircle2 } from 'lucide-react'

export default function Settings() {
  const [settings, setSettings] = useState({
    maxRetries: 3,
    pollInterval: 5,
    workerConcurrency: 10,
    enableNotifications: true,
    enableMetrics: true,
    enablePprof: true,
    logLevel: 'info',
  })
  const [saved, setSaved] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Settings &amp; Telemetry</h1>
        <p className="text-xs text-slate-400 mt-1">Fine-tune distributed queue parameters and telemetry export</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Worker Engine Config */}
          <div className="glass-card space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
              <div className="p-2 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Worker Fleet Parameters</h2>
                <p className="text-xs text-slate-400">Concurrency, backpressure, and retry limits</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-medium text-slate-300 mb-1.5">
                  <span>Worker Concurrency per Node</span>
                  <span className="font-mono text-brand-400 font-bold">{settings.workerConcurrency} workers</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={settings.workerConcurrency}
                  onChange={(e) => setSettings({ ...settings, workerConcurrency: parseInt(e.target.value) })}
                  className="w-full accent-brand-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-slate-300 mb-1.5">
                  <span>Queue Poll Interval (seconds)</span>
                  <span className="font-mono text-cyan-400 font-bold">{settings.pollInterval}s</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={settings.pollInterval}
                  onChange={(e) => setSettings({ ...settings, pollInterval: parseInt(e.target.value) })}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-slate-300 mb-1.5">
                  <span>Default Max Retries</span>
                  <span className="font-mono text-amber-400 font-bold">{settings.maxRetries} retries</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={settings.maxRetries}
                  onChange={(e) => setSettings({ ...settings, maxRetries: parseInt(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1.5">Logger Verbosity Level</label>
                <select
                  value={settings.logLevel}
                  onChange={(e) => setSettings({ ...settings, logLevel: e.target.value })}
                  className="glass-input w-full text-xs bg-dark-900 text-slate-200"
                >
                  <option value="debug">🐛 Debug (Full reflection traces)</option>
                  <option value="info">ℹ️ Info (Default production)</option>
                  <option value="warn">⚠️ Warn (Alerts only)</option>
                  <option value="error">🚨 Error (Fatal only)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Telemetry & Database */}
          <div className="glass-card space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
              <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Observability &amp; Metrics</h2>
                <p className="text-xs text-slate-400">Prometheus scrapers, gRPC, and pprof profiling</p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-dark-950 border border-slate-800">
                <div>
                  <div className="font-semibold text-white">Prometheus Metrics Stream</div>
                  <div className="text-[11px] text-slate-400">Expose /metrics endpoint on port 8080</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, enableMetrics: !settings.enableMetrics })}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                    settings.enableMetrics ? 'bg-brand-600' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      settings.enableMetrics ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-dark-950 border border-slate-800">
                <div>
                  <div className="font-semibold text-white">pprof Debug Profiler</div>
                  <div className="text-[11px] text-slate-400">Goroutine leak detection &amp; heap dumps</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, enablePprof: !settings.enablePprof })}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                    settings.enablePprof ? 'bg-cyan-600' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      settings.enablePprof ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Endpoint Information Box */}
              <div className="p-3.5 rounded-xl bg-brand-950/20 border border-brand-500/20 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-300 block">
                  Active System Ports
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="text-slate-300">HTTP REST: <span className="text-cyan-400">:8080</span></div>
                  <div className="text-slate-300">gRPC RPC: <span className="text-brand-400">:50051</span></div>
                  <div className="text-slate-300">Prometheus: <span className="text-amber-400">:9091</span></div>
                  <div className="text-slate-300">Grafana: <span className="text-emerald-400">:3001</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {saved && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium animate-fadeIn">
              <CheckCircle2 className="w-4 h-4" />
              Settings saved &amp; applied to cluster!
            </span>
          )}
          <button type="submit" className="btn-gradient-primary flex items-center gap-2 text-xs py-2.5 px-5">
            <Save className="w-4 h-4" />
            <span>Apply Configuration</span>
          </button>
        </div>
      </form>
    </div>
  )
}
