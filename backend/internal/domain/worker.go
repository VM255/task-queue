package domain

import (
	"time"
)

// WorkerStatus represents the current state of a worker instance
type WorkerStatus string

const (
	WorkerStatusIdle     WorkerStatus = "idle"
	WorkerStatusBusy     WorkerStatus = "busy"
	WorkerStatusPaused   WorkerStatus = "paused"
	WorkerStatusShutdown WorkerStatus = "shutdown"
)

// Worker represents a running worker instance
// LEARNING: Go structs can have embedded types (anonymous fields) for composition
type Worker struct {
	ID           string        `json:"id" db:"id"` // Unique worker instance ID
	Hostname     string        `json:"hostname" db:"hostname"`
	PID          int           `json:"pid" db:"pid"`
	Status       WorkerStatus  `json:"status" db:"status"`
	CurrentJobID *string       `json:"current_job_id,omitempty" db:"current_job_id"`
	QueueIDs     []string      `json:"queue_ids" db:"queue_ids"` // Queues this worker listens to
	Concurrency  int           `json:"concurrency" db:"concurrency"`
	StartedAt    time.Time     `json:"started_at" db:"started_at"`
	LastHeartbeat time.Time    `json:"last_heartbeat" db:"last_heartbeat"`
	Version      string        `json:"version" db:"version"`
	TenantID     string        `json:"tenant_id" db:"tenant_id"`
}

// IsHealthy checks if worker has sent heartbeat recently
func (w *Worker) IsHealthy(timeout time.Duration) bool {
	return time.Since(w.LastHeartbeat) < timeout
}

// WorkerPoolConfig controls worker behavior
type WorkerPoolConfig struct {
	Concurrency      int           // Number of concurrent workers
	PollInterval     time.Duration // How often to poll for new jobs
	HeartbeatInterval time.Duration
	MaxRetries       int
	RetryBackoff     time.Duration // Exponential backoff base
	DeadLetterAfter  int           // Move to DLQ after N retries
	JobTimeout       time.Duration // Kill job if running too long
}
