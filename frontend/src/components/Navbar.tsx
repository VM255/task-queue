import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Layers, Cpu, Sliders, Zap, Plus, Radio } from 'lucide-react'

interface NavbarProps {
  onOpenNewJob?: () => void
  wsConnected?: boolean
}

export default function Navbar({ onOpenNewJob, wsConnected = true }: NavbarProps) {
  const location = useLocation()

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/jobs', label: 'Task Queue', icon: Layers },
    { path: '/workers', label: 'Worker Nodes', icon: Cpu },
    { path: '/settings', label: 'Config & Telemetry', icon: Sliders },
  ]

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-dark-950/80 backdrop-blur-xl transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-brand-500/30 group-hover:scale-105 transition-transform duration-200">
                <div className="w-full h-full bg-dark-950/80 backdrop-blur-sm rounded-[10px] flex items-center justify-center">
                  <Zap className="w-5 h-5 text-brand-400 fill-brand-400/20 group-hover:text-cyan-300 transition-colors" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                    TaskFlow
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-300 border border-brand-500/30 uppercase tracking-wider">
                    v1.0 Go
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                  Distributed Orchestrator
                </p>
              </div>
            </Link>

            {/* Navigation links */}
            <nav className="hidden md:flex items-center gap-1.5 pl-4 border-l border-slate-800">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 ${
                      isActive
                        ? 'text-white bg-slate-800/80 border border-slate-700/80 shadow-md shadow-black/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-brand-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-gradient-to-r from-brand-500 to-cyan-400 rounded-full" />
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-3">
            {/* Live Socket Status Badge */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs">
              <Radio className={`w-3.5 h-3.5 ${wsConnected ? 'text-emerald-400 animate-pulse' : 'text-rose-400'}`} />
              <span className="font-medium text-slate-300">
                {wsConnected ? 'Stream Active' : 'Disconnected'}
              </span>
              <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-rose-500'}`} />
            </div>

            {/* Quick Action Button */}
            <button
              onClick={onOpenNewJob}
              className="btn-gradient-primary flex items-center gap-2 text-xs py-2 px-3.5"
            >
              <Plus className="w-4 h-4" />
              <span>Enqueue Task</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
