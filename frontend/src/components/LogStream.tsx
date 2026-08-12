import { useEffect, useRef, useState } from 'react'
import { useWebSocket } from '../hooks/useWebSocket'
import { Terminal, Wifi, WifiOff } from 'lucide-react'

interface LogEntry {
  timestamp: string
  level: string
  message: string
  worker?: string
  job?: string
}

export default function LogStream() {
  const { lastMessage, status } = useWebSocket('ws://localhost:8080/ws')
  const [logs, setLogs] = useState<LogEntry[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (lastMessage) {
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: 'info',
        message: JSON.stringify(lastMessage),
      }
      setLogs((prev) => [...prev.slice(-99), entry])
    }
  }, [lastMessage])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs])

  const levelColors: Record<string, string> = {
    info: 'text-blue-600',
    warn: 'text-yellow-600',
    error: 'text-red-600',
    debug: 'text-gray-600',
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Terminal className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold">Live Log Stream</h2>
        </div>
        <div className="flex items-center space-x-2">
          {status === 'connected' ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-500" />
          )}
          <span className={`text-xs ${status === 'connected' ? 'text-green-600' : 'text-red-600'}`}>
            {status}
          </span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="h-64 overflow-y-auto bg-gray-900 rounded-lg p-4 font-mono text-xs"
      >
        {logs.length === 0 ? (
          <div className="text-gray-500 text-center py-8">Waiting for events...</div>
        ) : (
          logs.map((log, i) => (
            <div key={i} className="mb-1">
              <span className="text-gray-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
              <span className={levelColors[log.level] || 'text-gray-400'}>[{log.level.toUpperCase()}]</span>{' '}
              <span className="text-gray-300">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
