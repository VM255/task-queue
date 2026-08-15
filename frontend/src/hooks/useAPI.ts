import { useState, useCallback } from 'react'
import { api } from '../utils/api'

interface UseAPIState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

export function useAPI<T>() {
  const [state, setState] = useState<UseAPIState<T>>({
    data: null,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (method: 'get' | 'post' | 'put' | 'delete', url: string, body?: unknown) => {
    setState(prev => ({ ...prev, loading: true, error: null }))
    try {
      const response = method === 'get' || method === 'delete' 
        ? await api[method](url)
        : await api[method](url, body)
      setState({ data: response.data, loading: false, error: null })
      return response.data
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred'
      setState(prev => ({ ...prev, loading: false, error: message }))
      throw err
    }
  }, [])

  return { ...state, execute }
}
