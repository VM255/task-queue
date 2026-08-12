import { create } from 'zustand'
import type { Worker } from '../types'

interface WorkerStore {
  workers: Worker[]
  setWorkers: (workers: Worker[]) => void
  updateWorker: (worker: Worker) => void
}

export const useWorkerStore = create<WorkerStore>((set) => ({
  workers: [],
  setWorkers: (workers) => set({ workers }),
  updateWorker: (worker) => set((state) => ({
    workers: state.workers.map((w) => (w.id === worker.id ? worker : w)),
  })),
}))
