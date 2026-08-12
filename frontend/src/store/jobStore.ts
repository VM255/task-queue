import { create } from 'zustand'
import type { Job, JobStats } from '../types'

interface JobStore {
  jobs: Job[]
  stats: JobStats | null
  selectedJob: Job | null
  setJobs: (jobs: Job[]) => void
  addJob: (job: Job) => void
  updateJob: (job: Job) => void
  setStats: (stats: JobStats) => void
  setSelectedJob: (job: Job | null) => void
  updateJobStatus: (jobId: string, status: string) => void
}

export const useJobStore = create<JobStore>((set) => ({
  jobs: [],
  stats: null,
  selectedJob: null,
  setJobs: (jobs) => set({ jobs }),
  addJob: (job) => set((state) => ({ jobs: [job, ...state.jobs] })),
  updateJob: (job) => set((state) => ({
    jobs: state.jobs.map((j) => (j.id === job.id ? job : j)),
  })),
  setStats: (stats) => set({ stats }),
  setSelectedJob: (job) => set({ selectedJob: job }),
  updateJobStatus: (jobId, status) => set((state) => ({
    jobs: state.jobs.map((j) => (j.id === jobId ? { ...j, status: status as Job['status'] } : j)),
  })),
}))
