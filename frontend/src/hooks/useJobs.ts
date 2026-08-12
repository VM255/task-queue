import { useState, useEffect, useCallback } from 'react'
import { api } from '../utils/api'
import type { Job, JobStats } from '../types'

export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [stats, setStats] = useState<JobStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)

  const fetchJobs = useCallback(async (params?: { status?: string; limit?: number; offset?: number }) => {
    setLoading(true)
    try {
      const response = await api.get('/jobs', { params })
      setJobs(response.data.data || [])
      setTotal(response.data.total || 0)
    } catch (err) {
      console.error('Failed to fetch jobs:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const response = await api.get('/stats')
      setStats(response.data)
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    }
  }, [])

  const createJob = useCallback(async (jobData: {
    queue_id: string
    name: string
    type: string
    payload?: Record<string, unknown>
    priority?: number
    max_retries?: number
  }) => {
    try {
      const response = await api.post('/jobs', jobData)
      setJobs(prev => [response.data, ...prev])
      return response.data
    } catch (err) {
      console.error('Failed to create job:', err)
      throw err
    }
  }, [])

  const cancelJob = useCallback(async (id: string) => {
    try {
      await api.post(`/jobs/${id}/cancel`)
      setJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'cancelled' as const } : j))
    } catch (err) {
      console.error('Failed to cancel job:', err)
    }
  }, [])

  const retryJob = useCallback(async (id: string) => {
    try {
      const response = await api.post(`/jobs/${id}/retry`)
      setJobs(prev => prev.map(j => j.id === id ? response.data : j))
    } catch (err) {
      console.error('Failed to retry job:', err)
    }
  }, [])

  useEffect(() => {
    fetchJobs()
    fetchStats()
  }, [fetchJobs, fetchStats])

  return {
    jobs,
    stats,
    loading,
    total,
    fetchJobs,
    fetchStats,
    createJob,
    cancelJob,
    retryJob,
  }
}
