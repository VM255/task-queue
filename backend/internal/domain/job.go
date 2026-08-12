package domain

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// LEARNING: Go uses structs instead of classes. No inheritance, only composition.
// LEARNING: Tags (backtick strings) are used for JSON serialization, DB mapping, etc.

// JobStatus represents the current state of a job
type JobStatus string

const (
	JobStatusPending    JobStatus = "pending"
	JobStatusRunning    JobStatus = "running"
	JobStatusCompleted  JobStatus = "completed"
	JobStatusFailed     JobStatus = "failed"
	JobStatusCancelled  JobStatus = "cancelled"
	JobStatusRetrying   JobStatus = "retrying"
	JobStatusDeadLetter JobStatus = "dead_letter"
)

// JobPriority determines execution order (higher = more urgent)
type JobPriority int

const (
	PriorityLow      JobPriority = 1
	PriorityNormal   JobPriority = 5
	PriorityHigh     JobPriority = 10
	PriorityCritical JobPriority = 20
)

// Job represents a unit of work in the queue
// LEARNING: In Go, we export fields by capitalizing the first letter (public)
// Uncapitalized fields are private to the package
type Job struct {
	ID          uuid.UUID       `json:"id" db:"id"`
	QueueID     uuid.UUID       `json:"queue_id" db:"queue_id"`
	DAGID       *uuid.UUID      `json:"dag_id,omitempty" db:"dag_id"`
	Name        string          `json:"name" db:"name"`
	Type        string          `json:"type" db:"type"`           // e.g., "email", "webhook", "compute"
	Payload     json.RawMessage `json:"payload" db:"payload"`     // Flexible JSON payload
	Status      JobStatus       `json:"status" db:"status"`
	Priority    JobPriority     `json:"priority" db:"priority"`
	MaxRetries  int             `json:"max_retries" db:"max_retries"`
	RetryCount  int             `json:"retry_count" db:"retry_count"`
	WorkerID    *string         `json:"worker_id,omitempty" db:"worker_id"`
	ScheduledAt *time.Time      `json:"scheduled_at,omitempty" db:"scheduled_at"`
	StartedAt   *time.Time      `json:"started_at,omitempty" db:"started_at"`
	CompletedAt *time.Time      `json:"completed_at,omitempty" db:"completed_at"`
	Error       *string         `json:"error,omitempty" db:"error"`
	Result      json.RawMessage `json:"result,omitempty" db:"result"`
	CreatedAt   time.Time       `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at" db:"updated_at"`
	ExpiresAt   *time.Time      `json:"expires_at,omitempty" db:"expires_at"`
	TenantID    string          `json:"tenant_id" db:"tenant_id"` // For multi-tenancy
}

// JobResult holds the outcome of job execution
type JobResult struct {
	Success bool            `json:"success"`
	Output  json.RawMessage `json:"output,omitempty"`
	Error   string          `json:"error,omitempty"`
	Metrics JobMetrics      `json:"metrics"`
}

// JobMetrics tracks execution performance
type JobMetrics struct {
	WaitTimeMs     int64 `json:"wait_time_ms"`     // Time spent in queue
	ExecutionTimeMs int64 `json:"execution_time_ms"` // Time spent processing
	RetryCount     int   `json:"retry_count"`
}

// IsRetryable checks if the job can be retried
// LEARNING: Methods in Go are functions with a receiver argument
// (j *Job) is the receiver - like 'this' in other languages but explicit
func (j *Job) IsRetryable() bool {
	return j.RetryCount < j.MaxRetries && j.Status != JobStatusCancelled
}

// ShouldExecute checks if it's time to run this job
func (j *Job) ShouldExecute(now time.Time) bool {
	if j.ScheduledAt == nil {
		return true
	}
	return now.After(*j.ScheduledAt) || now.Equal(*j.ScheduledAt)
}

// IncrementRetry increases retry count and updates status
func (j *Job) IncrementRetry() {
	j.RetryCount++
	j.Status = JobStatusRetrying
	j.WorkerID = nil
	j.StartedAt = nil
}

// MarkCompleted sets job as completed with result
func (j *Job) MarkCompleted(result JobResult) {
	now := time.Now()
	j.Status = JobStatusCompleted
	j.Result, _ = json.Marshal(result)
	j.CompletedAt = &now
	j.Error = nil
}

// MarkFailed sets job as failed with error
func (j *Job) MarkFailed(err string) {
	now := time.Now()
	j.Status = JobStatusFailed
	j.Error = &err
	j.CompletedAt = &now
}

// MoveToDeadLetter moves job to dead letter queue
func (j *Job) MoveToDeadLetter() {
	j.Status = JobStatusDeadLetter
}

// JobFilter provides query parameters for listing jobs
// LEARNING: Go doesn't have optional parameters. We use structs with pointers for optional fields
type JobFilter struct {
	Status     *JobStatus
	QueueID    *uuid.UUID
	DAGID      *uuid.UUID
	WorkerID   *string
	TenantID   *string
	Type       *string
	Priority   *JobPriority
	Limit      int
	Offset     int
	OrderBy    string // "created_at", "priority", "scheduled_at"
	OrderDesc  bool
}

// JobStats holds aggregate statistics
type JobStats struct {
	Pending    int64 `json:"pending"`
	Running    int64 `json:"running"`
	Completed  int64 `json:"completed"`
	Failed     int64 `json:"failed"`
	DeadLetter int64 `json:"dead_letter"`
	Total      int64 `json:"total"`
}
