import { useState, useEffect, useRef, useCallback } from 'react'

interface WebSocketMessage {
  type: string
  [key: string]: unknown
}

interface UseWebSocketReturn {
  lastMessage: WebSocketMessage | null
  status: 'connecting' | 'connected' | 'disconnected' | 'error'
  send: (data: unknown) => void
}

export function useWebSocket(url: string): UseWebSocketReturn {
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const [status, setStatus] = useState<UseWebSocketReturn['status']>('connecting')
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        setStatus('connected')
        console.log('WebSocket connected')
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as WebSocketMessage
          setLastMessage(data)
        } catch {
          setLastMessage({ type: 'raw', data: event.data })
        }
      }

      ws.onclose = () => {
        setStatus('disconnected')
        // Auto-reconnect after 3 seconds
        reconnectTimerRef.current = setTimeout(connect, 3000)
      }

      ws.onerror = () => {
        setStatus('error')
        ws.close()
      }
    } catch {
      setStatus('error')
    }
  }, [url])

  const send = useCallback((data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof data === 'string' ? data : JSON.stringify(data))
    }
  }, [])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current)
      }
      wsRef.current?.close()
    }
  }, [connect])

  return { lastMessage, status, send }
}
