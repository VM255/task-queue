import { useState } from 'react'
import { Save, Bell, Shield, Database, Server } from 'lucide-react'

export default function Settings() {
  const [settings, setSettings] = useState({
    maxRetries: 3,
    pollInterval: 5,
    workerConcurrency: 10,
    enableNotifications: true,
    enableMetrics: true,
    logLevel: 'info',
  })

  const handleSave = () => {
    console.log('Saving settings:', settings)
    // API call to save settings
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Configure your TaskFlow instance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Worker Settings */}
        <div className="card">
          <div className="flex items-center space-x-2 mb-4">
            <Server className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold">Worker Configuration</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Default Max Retries
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={settings.maxRetries}
                onChange={(e) => setSettings({ ...settings, maxRetries: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Poll Interval (seconds)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.pollInterval}
                onChange={(e) => setSettings({ ...settings, pollInterval: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Worker Concurrency
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={settings.workerConcurrency}
                onChange={(e) => setSettings({ ...settings, workerConcurrency: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="card">
          <div className="flex items-center space-x-2 mb-4">
            <Database className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold">System</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">Enable Notifications</div>
                <div className="text-xs text-gray-500">Send alerts for failed jobs</div>
              </div>
              <button
                onClick={() => setSettings({ ...settings, enableNotifications: !settings.enableNotifications })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.enableNotifications ? 'bg-primary-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.enableNotifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">Enable Metrics</div>
                <div className="text-xs text-gray-500">Collect Prometheus metrics</div>
              </div>
              <button
                onClick={() => setSettings({ ...settings, enableMetrics: !settings.enableMetrics })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.enableMetrics ? 'bg-primary-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.enableMetrics ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Log Level
              </label>
              <select
                value={settings.logLevel}
                onChange={(e) => setSettings({ ...settings, logLevel: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="debug">Debug</option>
                <option value="info">Info</option>
                <option value="warn">Warn</option>
                <option value="error">Error</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="btn-primary flex items-center space-x-2"
        >
          <Save className="w-4 h-4" />
          <span>Save Settings</span>
        </button>
      </div>
    </div>
  )
}
