package service

import (
	"context"
	"fmt"

	"github.com/google/uuid"

	"taskflow/backend/internal/domain"
	"taskflow/backend/internal/repository"
)

// QueueService defines business operations for queues
type QueueService interface {
	CreateQueue(ctx context.Context, name, description, tenantID string, maxWorkers, rateLimit int) (*domain.Queue, error)
	GetQueue(ctx context.Context, id uuid.UUID) (*domain.Queue, error)
	ListQueues(ctx context.Context, tenantID string) ([]*domain.Queue, error)
	UpdateQueue(ctx context.Context, queue *domain.Queue) error
	DeleteQueue(ctx context.Context, id uuid.UUID) error
	GetQueueStats(ctx context.Context, id uuid.UUID) (*domain.QueueStats, error)
}

type queueService struct {
	repo repository.QueueRepository
}

func NewQueueService(repo repository.QueueRepository) QueueService {
	return &queueService{repo: repo}
}

func (s *queueService) CreateQueue(ctx context.Context, name, description, tenantID string, maxWorkers, rateLimit int) (*domain.Queue, error) {
	if tenantID == "" {
		tenantID = "default"
	}
	if maxWorkers == 0 {
		maxWorkers = 10
	}
	if rateLimit == 0 {
		rateLimit = 100
	}

	queue := &domain.Queue{
		ID:          uuid.New(),
		Name:        name,
		Description: description,
		TenantID:    tenantID,
		MaxWorkers:  maxWorkers,
		RateLimit:   rateLimit,
	}

	if err := s.repo.Create(ctx, queue); err != nil {
		return nil, fmt.Errorf("create queue: %w", err)
	}
	return queue, nil
}

func (s *queueService) GetQueue(ctx context.Context, id uuid.UUID) (*domain.Queue, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *queueService) ListQueues(ctx context.Context, tenantID string) ([]*domain.Queue, error) {
	if tenantID == "" {
		tenantID = "default"
	}
	return s.repo.List(ctx, tenantID)
}

func (s *queueService) UpdateQueue(ctx context.Context, queue *domain.Queue) error {
	return s.repo.Update(ctx, queue)
}

func (s *queueService) DeleteQueue(ctx context.Context, id uuid.UUID) error {
	return s.repo.Delete(ctx, id)
}

func (s *queueService) GetQueueStats(ctx context.Context, id uuid.UUID) (*domain.QueueStats, error) {
	// This would need a job repository method - simplified for demo
	return &domain.QueueStats{
		QueueID:      id,
		QueueName:    "demo",
		PendingCount: 10,
	}, nil
}
