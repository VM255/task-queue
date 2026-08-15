package service

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/robfig/cron/v3"

	"taskflow/backend/internal/domain"
	"taskflow/backend/internal/repository"
)

// Scheduler handles cron-based job scheduling and DAG execution
// LEARNING: cron/v3 is the standard cron library for Go
type Scheduler struct {
	jobRepo   repository.JobRepository
	queueRepo repository.QueueRepository
	cron      *cron.Cron
	jobs      map[string]cron.EntryID // job name -> cron entry ID
}

// NewScheduler creates a new job scheduler
func NewScheduler(jobRepo repository.JobRepository, queueRepo repository.QueueRepository) *Scheduler {
	return &Scheduler{
		jobRepo:   jobRepo,
		queueRepo: queueRepo,
		cron:      cron.New(cron.WithSeconds()),
		jobs:      make(map[string]cron.EntryID),
	}
}

// Start begins the scheduler
func (s *Scheduler) Start() {
	s.cron.Start()
}

// Stop halts the scheduler
func (s *Scheduler) Stop() {
	ctx := s.cron.Stop()
	<-ctx.Done()
}

// ScheduleJob creates a recurring job based on cron expression
func (s *Scheduler) ScheduleJob(ctx context.Context, name, cronExpr, queueID string, jobType string, payload []byte) error {
	qID, err := uuid.Parse(queueID)
	if err != nil {
		return fmt.Errorf("invalid queue_id: %w", err)
	}

	entryID, err := s.cron.AddFunc(cronExpr, func() {
		// Create a new job instance
		job := &domain.Job{
			ID:       uuid.New(),
			QueueID:  qID,
			Name:     name,
			Type:     jobType,
			Payload:  payload,
			Status:   domain.JobStatusPending,
			Priority: domain.PriorityNormal,
			TenantID: "default",
		}
		if err := s.jobRepo.Create(ctx, job); err != nil {
			fmt.Printf("Scheduled job creation failed: %v\n", err)
		}
	})
	if err != nil {
		return fmt.Errorf("invalid cron expression: %w", err)
	}

	s.jobs[name] = entryID
	return nil
}

// UnscheduleJob removes a scheduled job
func (s *Scheduler) UnscheduleJob(name string) error {
	entryID, ok := s.jobs[name]
	if !ok {
		return fmt.Errorf("job not found: %s", name)
	}
	s.cron.Remove(entryID)
	delete(s.jobs, name)
	return nil
}

// ExecuteDAG runs a DAG workflow
func (s *Scheduler) ExecuteDAG(ctx context.Context, dag *domain.DAG) (*domain.DAGExecution, error) {
	exec := &domain.DAGExecution{
		ID:     uuid.New(),
		DAGID:  dag.ID,
		Status: domain.DAGExecStatusPending,
		JobMap: make(map[string]uuid.UUID),
	}

	if err := s.jobRepo.CreateDAGExecution(ctx, exec); err != nil {
		return nil, err
	}

	// Build dependency graph
	// LEARNING: Topological sort to determine execution order
	// For simplicity, we'll execute all root nodes first

	exec.Status = domain.DAGExecStatusRunning
	now := time.Now()
	exec.StartedAt = &now

	// Create jobs for each node
	for _, node := range dag.Nodes {
		job := &domain.Job{
			ID:       uuid.New(),
			QueueID:  dag.ID, // Use DAG ID as queue for organization
			DAGID:    &dag.ID,
			Name:     node.Name,
			Type:     node.Type,
			Payload:  node.Payload,
			Status:   domain.JobStatusPending,
			Priority: node.Priority,
			MaxRetries: node.Retries,
			TenantID: dag.TenantID,
		}
		if err := s.jobRepo.Create(ctx, job); err != nil {
			return nil, fmt.Errorf("create dag job: %w", err)
		}
		exec.JobMap[node.ID] = job.ID
	}

	if err := s.jobRepo.UpdateDAGExecution(ctx, exec); err != nil {
		return nil, err
	}

	return exec, nil
}
