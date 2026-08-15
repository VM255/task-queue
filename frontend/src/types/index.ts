export interface Job {
  id: string
  queue_id: string
  dag_id?: string
  name: string
  type: string
  payload?: Record<string, unknown>
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'retrying' | 'dead_letter'
  priority: number
  max_retries: number
  retry_count: number
  worker_id?: string
  scheduled_at?: string
  started_at?: string
  completed_at?: string
  error?: string
  result?: Record<string, unknown>
  created_at: string
  updated_at: string
  tenant_id: string
}

export interface Queue {
  id: string
  name: string
  description: string
  tenant_id: string
  max_workers: number
  rate_limit: number
  created_at: string
  updated_at: string
}

export interface Worker {
  id: string
  hostname: string
  pid: number
  status: 'idle' | 'busy' | 'paused' | 'shutdown'
  current_job_id?: string
  queue_ids: string[]
  concurrency: number
  started_at: string
  last_heartbeat: string
  version: string
  tenant_id: string
}

export interface JobStats {
  pending: number
  running: number
  completed: number
  failed: number
  dead_letter: number
  total: number
}

export interface QueueStats {
  queue_id: string
  queue_name: string
  pending_count: number
  running_count: number
  completed_count: number
  failed_count: number
  avg_wait_time_ms: number
  avg_exec_time_ms: number
  throughput_per_min: number
}

export interface DAGNode {
  id: string
  name: string
  type: string
  payload: Record<string, unknown>
  priority: number
  retries: number
  timeout: number
}

export interface DAGEdge {
  from: string
  to: string
}

export interface DAG {
  id: string
  name: string
  description: string
  tenant_id: string
  status: string
  nodes: DAGNode[]
  edges: DAGEdge[]
  created_at: string
  updated_at: string
}
