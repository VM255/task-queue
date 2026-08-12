package domain

import (
	"time"

	"github.com/google/uuid"
)

// Queue represents a named queue for organizing jobs
// LEARNING: Go favors composition over inheritance. Queue embeds no parent type.
type Queue struct {
	ID          uuid.UUID `json:"id" db:"id"`
	Name        string    `json:"name" db:"name"`
	Description string    `json:"description" db:"description"`
	TenantID    string    `json:"tenant_id" db:"tenant_id"`
	MaxWorkers  int       `json:"max_workers" db:"max_workers"` // Concurrency limit per queue
	RateLimit   int       `json:"rate_limit" db:"rate_limit"`   // Jobs per second
	CreatedAt   time.Time `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time `json:"updated_at" db:"updated_at"`
}

// QueueStats provides real-time queue metrics
type QueueStats struct {
	QueueID        uuid.UUID `json:"queue_id"`
	QueueName      string    `json:"queue_name"`
	PendingCount   int64     `json:"pending_count"`
	RunningCount   int64     `json:"running_count"`
	CompletedCount int64     `json:"completed_count"`
	FailedCount    int64     `json:"failed_count"`
	AvgWaitTimeMs  float64   `json:"avg_wait_time_ms"`
	AvgExecTimeMs  float64   `json:"avg_exec_time_ms"`
	ThroughputPerMin float64 `json:"throughput_per_min"`
}
