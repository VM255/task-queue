import { useState } from 'react'
import { useJobs } from '../hooks/useJobs'
import { statusColor, formatDate } from '../utils/format'
import { Plus, Search, Filter, RotateCcw, X } from 'lucide-react'

export default function JobsPage() {
  const { jobs, loading, total, createJob, cancelJob, retryJob } = useJobs()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filter, setFilter] = useState('')

  const [formData, setFormData] = useState({
    queue_id: '11111111-1111-1111-1111-111111111111',
    name: '',
    type: 'email',
    payload: '{}',
    priority: 5,
    max_retries: 3,
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createJob({
        ...formData,
        payload: JSON.parse(formData.payload),
      })
      setShowCreateModal(false)
      setFormData({
        queue_id: '11111111-1111-1111-1111-111111111111',
        name: '',
        type: 'email',
        payload: '{}',
        priority: 5,
        max_retries: 3,
      })
    } catch (err) {
      console.error('Failed to create job:', err)
    }
  }

  const filteredJobs = jobs.filter((job) =>
    job.name.toLowerCase().includes(filter.toLowerCase()) ||
    job.type.toLowerCase().includes(filter.toLowerCase()) ||
    job.status.toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="text-gray-500 mt-1">{total} total jobs</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Job</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search jobs..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
        <button className="btn-secondary flex items-center space-x-2">
          <Filter className="w-4 h-4" />
          <span>Filter</span>
        </button>
      </div>

      {/* Jobs Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Name</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Type</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Priority</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Retries</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Created</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    Loading jobs...
                  </td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    No jobs found
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-sm">{job.name}</div>
                      <div className="text-xs text-gray-500">{job.id.slice(0, 8)}</div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{job.type}</td>
                    <td className="py-3 px-4">
                      <span className={`status-badge ${statusColor(job.status)}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{job.priority}</td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {job.retry_count}/{job.max_retries}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">{formatDate(job.created_at)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        {job.status === 'pending' && (
                          <button
                            onClick={() => cancelJob(job.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        {job.status === 'failed' && (
                          <button
                            onClick={() => retryJob(job.id)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
                            title="Retry"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Job Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Create New Job</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Job name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="email">Email</option>
                    <option value="webhook">Webhook</option>
                    <option value="compute">Compute</option>
                    <option value="report">Report</option>
                    <option value="cleanup">Cleanup</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payload (JSON)</label>
                <textarea
                  value={formData.payload}
                  onChange={(e) => setFormData({ ...formData, payload: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 font-mono text-sm"
                  rows={4}
                  placeholder='{"key": "value"}'
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
