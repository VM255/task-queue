package service

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"time"

	"github.com/google/uuid"

	"taskflow/backend/internal/domain"
	"taskflow/backend/internal/repository"
)

// WorkerService manages worker operations
type WorkerService interface {
	RegisterWorker(ctx context.Context, worker *domain.Worker) error
	Heartbeat(ctx context.Context, workerID string) error
	GetWorkers(ctx context.Context) ([]*domain.Worker, error)
	GetWorker(ctx context.Context, id string) (*domain.Worker, error)
}

type workerService struct {
	jobRepo repository.JobRepository
}

func NewWorkerService(jobRepo repository.JobRepository) WorkerService {
	return &workerService{jobRepo: jobRepo}
}

func (s *workerService) RegisterWorker(ctx context.Context, worker *domain.Worker) error {
	// In a real implementation, this would persist to DB
	// For demo, we just validate
	if worker.ID == "" {
		return fmt.Errorf("worker ID required")
	}
	return nil
}

func (s *workerService) Heartbeat(ctx context.Context, workerID string) error {
	// Update last heartbeat timestamp
	return nil
}

func (s *workerService) GetWorkers(ctx context.Context) ([]*domain.Worker, error) {
	// Return demo workers
	return []*domain.Worker{
		{
			ID:            "worker-1",
			Hostname:      "localhost",
			PID:           os.Getpid(),
			Status:        domain.WorkerStatusIdle,
			Concurrency:   10,
			StartedAt:     time.Now().Add(-time.Hour),
			LastHeartbeat: time.Now(),
			Version:       "1.0.0",
		},
	}, nil
}

func (s *workerService) GetWorker(ctx context.Context, id string) (*domain.Worker, error) {
	workers, err := s.GetWorkers(ctx)
	if err != nil {
		return nil, err
	}
	for _, w := range workers {
		if w.ID == id {
			return w, nil
		}
	}
	return nil, fmt.Errorf("worker not found: %s", id)
}
