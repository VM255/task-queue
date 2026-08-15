package repository

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"taskflow/backend/internal/domain"
)

// JobRepository handles all database operations for jobs
// LEARNING: Interfaces in Go are implicit - no 'implements' keyword needed
// Any type with these methods automatically satisfies the interface
type JobRepository interface {
	Create(ctx context.Context, job *domain.Job) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Job, error)
	Update(ctx context.Context, job *domain.Job) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, filter domain.JobFilter) ([]*domain.Job, int64, error)

	// Worker operations
	ClaimNextJob(ctx context.Context, workerID string, queueIDs []string) (*domain.Job, error)
	ReleaseJob(ctx context.Context, jobID uuid.UUID, workerID string) error

	// Statistics
	GetStats(ctx context.Context) (*domain.JobStats, error)
	GetQueueStats(ctx context.Context, queueID uuid.UUID) (*domain.QueueStats, error)

	// DAG operations
	CreateDAGExecution(ctx context.Context, exec *domain.DAGExecution) error
	UpdateDAGExecution(ctx context.Context, exec *domain.DAGExecution) error

	// Demo data
	SeedSampleData(ctx context.Context) error
}

// jobRepo implements JobRepository using Postgres
// LEARNING: In Go, we use lowercase for unexported struct names (private)
type jobRepo struct {
	pool *pgxpool.Pool
}

// NewJobRepository creates a new Postgres-backed job repository
// LEARNING: Constructor functions are named New{Type} by convention
func NewJobRepository(pool *pgxpool.Pool) JobRepository {
	return &jobRepo{pool: pool}
}

// Create inserts a new job into the database
// LEARNING: Go uses explicit error returns instead of exceptions
// Every function that can fail returns (result, error)
func (r *jobRepo) Create(ctx context.Context, job *domain.Job) error {
	// LEARNING: $1, $2 are positional parameters - pgx handles SQL injection protection
	query := `
		INSERT INTO jobs (id, queue_id, dag_id, name, type, payload, status, priority, 
		                  max_retries, retry_count, scheduled_at, tenant_id, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
	`

	_, err := r.pool.Exec(ctx, query,
		job.ID, job.QueueID, job.DAGID, job.Name, job.Type, job.Payload,
		job.Status, job.Priority, job.MaxRetries, job.RetryCount,
		job.ScheduledAt, job.TenantID,
	)
	if err != nil {
		return fmt.Errorf("create job: %w", err)
	}
	return nil
}

// GetByID retrieves a job by its UUID
func (r *jobRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Job, error) {
	query := `
		SELECT id, queue_id, dag_id, name, type, payload, status, priority,
		       max_retries, retry_count, worker_id, scheduled_at, started_at,
		       completed_at, error, result, created_at, updated_at, tenant_id
		FROM jobs WHERE id = $1
	`

	job := &domain.Job{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&job.ID, &job.QueueID, &job.DAGID, &job.Name, &job.Type, &job.Payload,
		&job.Status, &job.Priority, &job.MaxRetries, &job.RetryCount, &job.WorkerID,
		&job.ScheduledAt, &job.StartedAt, &job.CompletedAt, &job.Error,
		&job.Result, &job.CreatedAt, &job.UpdatedAt, &job.TenantID,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, fmt.Errorf("job not found: %s", id)
		}
		return nil, fmt.Errorf("get job: %w", err)
	}
	return job, nil
}

// Update modifies an existing job
func (r *jobRepo) Update(ctx context.Context, job *domain.Job) error {
	query := `
		UPDATE jobs SET
			queue_id = $2, dag_id = $3, name = $4, type = $5, payload = $6,
			status = $7, priority = $8, max_retries = $9, retry_count = $10,
			worker_id = $11, scheduled_at = $12, started_at = $13,
			completed_at = $14, error = $15, result = $16, updated_at = NOW()
		WHERE id = $1
	`

	_, err := r.pool.Exec(ctx, query,
		job.ID, job.QueueID, job.DAGID, job.Name, job.Type, job.Payload,
		job.Status, job.Priority, job.MaxRetries, job.RetryCount,
		job.WorkerID, job.ScheduledAt, job.StartedAt,
		job.CompletedAt, job.Error, job.Result,
	)
	if err != nil {
		return fmt.Errorf("update job: %w", err)
	}
	return nil
}

// Delete removes a job permanently
func (r *jobRepo) Delete(ctx context.Context, id uuid.UUID) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM jobs WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete job: %w", err)
	}
	return nil
}

// List retrieves jobs with filtering and pagination
// LEARNING: Go uses functional options pattern or struct parameters for complex queries
func (r *jobRepo) List(ctx context.Context, filter domain.JobFilter) ([]*domain.Job, int64, error) {
	// Build dynamic query
	whereClause := "WHERE 1=1"
	args := []interface{}{}
	argCount := 0

	if filter.Status != nil {
		argCount++
		whereClause += fmt.Sprintf(" AND status = $%d", argCount)
		args = append(args, *filter.Status)
	}
	if filter.QueueID != nil {
		argCount++
		whereClause += fmt.Sprintf(" AND queue_id = $%d", argCount)
		args = append(args, *filter.QueueID)
	}
	if filter.TenantID != nil {
		argCount++
		whereClause += fmt.Sprintf(" AND tenant_id = $%d", argCount)
		args = append(args, *filter.TenantID)
	}

	// Count total
	countQuery := "SELECT COUNT(*) FROM jobs " + whereClause
	var total int64
	if err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total); err != nil {
		return nil, 0, fmt.Errorf("count jobs: %w", err)
	}

	// Fetch results
	orderDir := "ASC"
	if filter.OrderDesc {
		orderDir = "DESC"
	}
	if filter.OrderBy == "" {
		filter.OrderBy = "created_at"
	}

	query := fmt.Sprintf(`
		SELECT id, queue_id, dag_id, name, type, payload, status, priority,
		       max_retries, retry_count, worker_id, scheduled_at, started_at,
		       completed_at, error, result, created_at, updated_at, tenant_id
		FROM jobs %s
		ORDER BY %s %s
		LIMIT $%d OFFSET $%d
	`, whereClause, filter.OrderBy, orderDir, argCount+1, argCount+2)

	args = append(args, filter.Limit, filter.Offset)

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("list jobs: %w", err)
	}
	defer rows.Close()

	jobs := make([]*domain.Job, 0)
	for rows.Next() {
		job := &domain.Job{}
		err := rows.Scan(
			&job.ID, &job.QueueID, &job.DAGID, &job.Name, &job.Type, &job.Payload,
			&job.Status, &job.Priority, &job.MaxRetries, &job.RetryCount, &job.WorkerID,
			&job.ScheduledAt, &job.StartedAt, &job.CompletedAt, &job.Error,
			&job.Result, &job.CreatedAt, &job.UpdatedAt, &job.TenantID,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("scan job: %w", err)
		}
		jobs = append(jobs, job)
	}

	return jobs, total, nil
}

// ClaimNextJob atomically claims the next available job for a worker
// LEARNING: This uses Postgres advisory locks for distributed locking without extra infrastructure
// pg_advisory_lock provides application-level locking that's faster than row-level locks
func (r *jobRepo) ClaimNextJob(ctx context.Context, workerID string, queueIDs []string) (*domain.Job, error) {
	// LEARNING: CTE (Common Table Expression) with FOR UPDATE SKIP LOCKED
	// This is the key to distributed queue processing:
	// - FOR UPDATE locks the row
	// - SKIP LOCKED skips rows locked by other workers
	// - ORDER BY priority DESC, created_at ASC ensures high-priority jobs first

	// Convert queueIDs to array literal for SQL
	// LEARNING: pgx supports arrays natively

	query := `
		WITH next_job AS (
			SELECT id
			FROM jobs
			WHERE status = 'pending'
			  AND (scheduled_at IS NULL OR scheduled_at <= NOW())
			  AND queue_id = ANY($1)
			ORDER BY priority DESC, created_at ASC
			FOR UPDATE SKIP LOCKED
			LIMIT 1
		)
		UPDATE jobs j
		SET status = 'running',
		    worker_id = $2,
		    started_at = NOW(),
		    updated_at = NOW()
		FROM next_job nj
		WHERE j.id = nj.id
		RETURNING j.id, j.queue_id, j.dag_id, j.name, j.type, j.payload,
		          j.status, j.priority, j.max_retries, j.retry_count,
		          j.worker_id, j.scheduled_at, j.started_at, j.completed_at,
		          j.error, j.result, j.created_at, j.updated_at, j.tenant_id
	`

	job := &domain.Job{}
	err := r.pool.QueryRow(ctx, query, queueIDs, workerID).Scan(
		&job.ID, &job.QueueID, &job.DAGID, &job.Name, &job.Type, &job.Payload,
		&job.Status, &job.Priority, &job.MaxRetries, &job.RetryCount, &job.WorkerID,
		&job.ScheduledAt, &job.StartedAt, &job.CompletedAt, &job.Error,
		&job.Result, &job.CreatedAt, &job.UpdatedAt, &job.TenantID,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil // No jobs available - not an error
		}
		return nil, fmt.Errorf("claim job: %w", err)
	}
	return job, nil
}

// ReleaseJob releases a job back to the queue (e.g., worker crashed)
func (r *jobRepo) ReleaseJob(ctx context.Context, jobID uuid.UUID, workerID string) error {
	query := `
		UPDATE jobs SET
			status = 'pending',
			worker_id = NULL,
			started_at = NULL,
			updated_at = NOW()
		WHERE id = $1 AND worker_id = $2
	`
	_, err := r.pool.Exec(ctx, query, jobID, workerID)
	if err != nil {
		return fmt.Errorf("release job: %w", err)
	}
	return nil
}

// GetStats returns aggregate job statistics
func (r *jobRepo) GetStats(ctx context.Context) (*domain.JobStats, error) {
	query := `
		SELECT 
			COUNT(*) FILTER (WHERE status = 'pending') as pending,
			COUNT(*) FILTER (WHERE status = 'running') as running,
			COUNT(*) FILTER (WHERE status = 'completed') as completed,
			COUNT(*) FILTER (WHERE status = 'failed') as failed,
			COUNT(*) FILTER (WHERE status = 'dead_letter') as dead_letter,
			COUNT(*) as total
		FROM jobs
	`

	stats := &domain.JobStats{}
	err := r.pool.QueryRow(ctx, query).Scan(
		&stats.Pending, &stats.Running, &stats.Completed,
		&stats.Failed, &stats.DeadLetter, &stats.Total,
	)
	if err != nil {
		return nil, fmt.Errorf("get stats: %w", err)
	}
	return stats, nil
}

// GetQueueStats returns statistics for a specific queue
func (r *jobRepo) GetQueueStats(ctx context.Context, queueID uuid.UUID) (*domain.QueueStats, error) {
	query := `
		SELECT 
			q.id, q.name,
			COUNT(*) FILTER (WHERE j.status = 'pending') as pending,
			COUNT(*) FILTER (WHERE j.status = 'running') as running,
			COUNT(*) FILTER (WHERE j.status = 'completed') as completed,
			COUNT(*) FILTER (WHERE j.status = 'failed') as failed,
			COALESCE(AVG(EXTRACT(EPOCH FROM (j.started_at - j.created_at))) * 1000, 0) as avg_wait,
			COALESCE(AVG(EXTRACT(EPOCH FROM (j.completed_at - j.started_at))) * 1000, 0) as avg_exec
		FROM queues q
		LEFT JOIN jobs j ON j.queue_id = q.id
		WHERE q.id = $1
		GROUP BY q.id, q.name
	`

	stats := &domain.QueueStats{QueueID: queueID}
	err := r.pool.QueryRow(ctx, query, queueID).Scan(
		&stats.QueueID, &stats.QueueName, &stats.PendingCount,
		&stats.RunningCount, &stats.CompletedCount, &stats.FailedCount,
		&stats.AvgWaitTimeMs, &stats.AvgExecTimeMs,
	)
	if err != nil {
		return nil, fmt.Errorf("get queue stats: %w", err)
	}
	return stats, nil
}

// CreateDAGExecution inserts a new DAG execution record
func (r *jobRepo) CreateDAGExecution(ctx context.Context, exec *domain.DAGExecution) error {
	query := `
		INSERT INTO dag_executions (id, dag_id, status, job_map, created_at)
		VALUES ($1, $2, $3, $4, NOW())
	`
	jobMapJSON, _ := json.Marshal(exec.JobMap)
	_, err := r.pool.Exec(ctx, query, exec.ID, exec.DAGID, exec.Status, jobMapJSON)
	if err != nil {
		return fmt.Errorf("create dag execution: %w", err)
	}
	return nil
}

// UpdateDAGExecution updates a DAG execution
func (r *jobRepo) UpdateDAGExecution(ctx context.Context, exec *domain.DAGExecution) error {
	query := `
		UPDATE dag_executions SET
			status = $2, job_map = $3, started_at = $4, ended_at = $5, updated_at = NOW()
		WHERE id = $1
	`
	jobMapJSON, _ := json.Marshal(exec.JobMap)
	_, err := r.pool.Exec(ctx, query, exec.ID, exec.Status, jobMapJSON, exec.StartedAt, exec.EndedAt)
	if err != nil {
		return fmt.Errorf("update dag execution: %w", err)
	}
	return nil
}

// SeedSampleData creates demo jobs for testing
func (r *jobRepo) SeedSampleData(ctx context.Context) error {
	queueID := uuid.MustParse("11111111-1111-1111-1111-111111111111")

	// Create a default queue if not exists
	_, _ = r.pool.Exec(ctx, `
		INSERT INTO queues (id, name, description, tenant_id, max_workers, rate_limit)
		VALUES ($1, 'default', 'Default queue for all jobs', 'default', 10, 100)
		ON CONFLICT (id) DO NOTHING
	`, queueID)

	// Create sample jobs
	jobTypes := []string{"email", "webhook", "compute", "report", "cleanup"}
	statuses := []domain.JobStatus{domain.JobStatusPending, domain.JobStatusCompleted, domain.JobStatusFailed}

	for i := 0; i < 50; i++ {
		job := &domain.Job{
			ID:         uuid.New(),
			QueueID:    queueID,
			Name:       fmt.Sprintf("Sample Job %d", i+1),
			Type:       jobTypes[i%len(jobTypes)],
			Payload:    json.RawMessage(`{"demo": true, "index": ` + fmt.Sprintf("%d", i) + `}`),
			Status:     statuses[i%len(statuses)],
			Priority:   domain.JobPriority(i%20 + 1),
			MaxRetries: 3,
			TenantID:   "default",
		}
		if err := r.Create(ctx, job); err != nil {
			return err
		}
	}
	return nil
}
