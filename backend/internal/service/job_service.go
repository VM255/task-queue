package service

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"

	"taskflow/backend/internal/domain"
	"taskflow/backend/internal/repository"
)

// JobService defines business operations for jobs
type JobService interface {
	CreateJob(ctx context.Context, req CreateJobRequest) (*domain.Job, error)
	GetJob(ctx context.Context, id uuid.UUID) (*domain.Job, error)
	CancelJob(ctx context.Context, id uuid.UUID) error
	RetryJob(ctx context.Context, id uuid.UUID) (*domain.Job, error)
	ListJobs(ctx context.Context, filter domain.JobFilter) ([]*domain.Job, int64, error)
	GetStats(ctx context.Context) (*domain.JobStats, error)
}

// CreateJobRequest is the input for creating a job
// LEARNING: Request/Response structs separate API contracts from domain models
type CreateJobRequest struct {
	QueueID     string          `json:"queue_id" binding:"required"`
	Name        string          `json:"name" binding:"required"`
	Type        string          `json:"type" binding:"required"`
	Payload     json.RawMessage `json:"payload"`
	Priority    int             `json:"priority"`
	MaxRetries  int             `json:"max_retries"`
	ScheduledAt *time.Time      `json:"scheduled_at"`
	TenantID    string          `json:"tenant_id"`
}

// jobService implements JobService
type jobService struct {
	jobRepo   repository.JobRepository
	queueRepo repository.QueueRepository
}

// NewJobService creates a new job service
// LEARNING: Constructor functions return interfaces, not concrete types
// This allows swapping implementations for testing
func NewJobService(jobRepo repository.JobRepository, queueRepo repository.QueueRepository) JobService {
	return &jobService{
		jobRepo:   jobRepo,
		queueRepo: queueRepo,
	}
}

// CreateJob validates and creates a new job
func (s *jobService) CreateJob(ctx context.Context, req CreateJobRequest) (*domain.Job, error) {
	// Validate queue exists
	queueID, err := uuid.Parse(req.QueueID)
	if err != nil {
		return nil, fmt.Errorf("invalid queue_id: %w", err)
	}

	_, err = s.queueRepo.GetByID(ctx, queueID)
	if err != nil {
		return nil, fmt.Errorf("queue not found: %w", err)
	}

	// Set defaults
	priority := domain.JobPriority(req.Priority)
	if priority == 0 {
		priority = domain.PriorityNormal
	}
	maxRetries := req.MaxRetries
	if maxRetries == 0 {
		maxRetries = 3
	}
	tenantID := req.TenantID
	if tenantID == "" {
		tenantID = "default"
	}

	job := &domain.Job{
		ID:         uuid.New(),
		QueueID:    queueID,
		Name:       req.Name,
		Type:       req.Type,
		Payload:    req.Payload,
		Status:     domain.JobStatusPending,
		Priority:   priority,
		MaxRetries: maxRetries,
		ScheduledAt: req.ScheduledAt,
		TenantID:   tenantID,
	}

	if err := s.jobRepo.Create(ctx, job); err != nil {
		return nil, fmt.Errorf("create job: %w", err)
	}

	return job, nil
}

// GetJob retrieves a job by ID
func (s *jobService) GetJob(ctx context.Context, id uuid.UUID) (*domain.Job, error) {
	return s.jobRepo.GetByID(ctx, id)
}

// CancelJob stops a pending or running job
func (s *jobService) CancelJob(ctx context.Context, id uuid.UUID) error {
	job, err := s.jobRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if job.Status != domain.JobStatusPending && job.Status != domain.JobStatusRunning {
		return fmt.Errorf("cannot cancel job with status: %s", job.Status)
	}

	job.Status = domain.JobStatusCancelled
	return s.jobRepo.Update(ctx, job)
}

// RetryJob re-queues a failed job
func (s *jobService) RetryJob(ctx context.Context, id uuid.UUID) (*domain.Job, error) {
	job, err := s.jobRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if !job.IsRetryable() {
		return nil, fmt.Errorf("job cannot be retried (retries: %d/%d)", job.RetryCount, job.MaxRetries)
	}

	job.IncrementRetry()
	if err := s.jobRepo.Update(ctx, job); err != nil {
		return nil, fmt.Errorf("retry job: %w", err)
	}

	return job, nil
}

// ListJobs returns filtered job list
func (s *jobService) ListJobs(ctx context.Context, filter domain.JobFilter) ([]*domain.Job, int64, error) {
	if filter.Limit == 0 {
		filter.Limit = 20
	}
	if filter.Limit > 100 {
		filter.Limit = 100 // Max page size
	}
	return s.jobRepo.List(ctx, filter)
}

// GetStats returns system statistics
func (s *jobService) GetStats(ctx context.Context) (*domain.JobStats, error) {
	return s.jobRepo.GetStats(ctx)
}
