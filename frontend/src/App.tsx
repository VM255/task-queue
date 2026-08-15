import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import JobsPage from './pages/JobsPage'
import WorkersPage from './pages/WorkersPage'
import Settings from './pages/Settings'
import QuickJobModal from './components/QuickJobModal'
import { useJobs } from './hooks/useJobs'
import { useWebSocket } from './hooks/useWebSocket'

function App() {
  const [modalOpen, setModalOpen] = useState(false)
  const { createJob, fetchJobs, fetchStats } = useJobs()
  const { status } = useWebSocket('ws://localhost:8080/ws')

  const handleCreateJob = async (jobData: {
    queue_id: string
    name: string
    type: string
    payload: Record<string, unknown>
    priority: number
    max_retries: number
  }) => {
    await createJob(jobData)
    fetchJobs()
    fetchStats()
  }

  return (
    <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col selection:bg-brand-500 selection:text-white">
      <Navbar
        onOpenNewJob={() => setModalOpen(true)}
        wsConnected={status === 'connected'}
      />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/workers" element={<WorkersPage />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>

      {/* Global Enqueue Task Modal */}
      <QuickJobModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateJob}
      />
    </div>
  )
}

export default App
