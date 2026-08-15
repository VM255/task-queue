package repository

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"taskflow/backend/internal/domain"
)

// QueueRepository defines queue data operations
type QueueRepository interface {
	Create(ctx context.Context, queue *domain.Queue) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Queue, error)
	GetByName(ctx context.Context, name string, tenantID string) (*domain.Queue, error)
	Update(ctx context.Context, queue *domain.Queue) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, tenantID string) ([]*domain.Queue, error)
}

type queueRepo struct {
	pool *pgxpool.Pool
}

func NewQueueRepository(pool *pgxpool.Pool) QueueRepository {
	return &queueRepo{pool: pool}
}

func (r *queueRepo) Create(ctx context.Context, queue *domain.Queue) error {
	query := `
		INSERT INTO queues (id, name, description, tenant_id, max_workers, rate_limit, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
	`
	_, err := r.pool.Exec(ctx, query,
		queue.ID, queue.Name, queue.Description, queue.TenantID,
		queue.MaxWorkers, queue.RateLimit,
	)
	if err != nil {
		return fmt.Errorf("create queue: %w", err)
	}
	return nil
}

func (r *queueRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Queue, error) {
	query := `SELECT id, name, description, tenant_id, max_workers, rate_limit, created_at, updated_at FROM queues WHERE id = $1`

	queue := &domain.Queue{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&queue.ID, &queue.Name, &queue.Description, &queue.TenantID,
		&queue.MaxWorkers, &queue.RateLimit, &queue.CreatedAt, &queue.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, fmt.Errorf("queue not found: %s", id)
		}
		return nil, fmt.Errorf("get queue: %w", err)
	}
	return queue, nil
}

func (r *queueRepo) GetByName(ctx context.Context, name string, tenantID string) (*domain.Queue, error) {
	query := `SELECT id, name, description, tenant_id, max_workers, rate_limit, created_at, updated_at FROM queues WHERE name = $1 AND tenant_id = $2`

	queue := &domain.Queue{}
	err := r.pool.QueryRow(ctx, query, name, tenantID).Scan(
		&queue.ID, &queue.Name, &queue.Description, &queue.TenantID,
		&queue.MaxWorkers, &queue.RateLimit, &queue.CreatedAt, &queue.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, fmt.Errorf("queue not found: %s", name)
		}
		return nil, fmt.Errorf("get queue by name: %w", err)
	}
	return queue, nil
}

func (r *queueRepo) Update(ctx context.Context, queue *domain.Queue) error {
	query := `
		UPDATE queues SET
			name = $2, description = $3, max_workers = $4, rate_limit = $5, updated_at = NOW()
		WHERE id = $1
	`
	_, err := r.pool.Exec(ctx, query, queue.ID, queue.Name, queue.Description, queue.MaxWorkers, queue.RateLimit)
	if err != nil {
		return fmt.Errorf("update queue: %w", err)
	}
	return nil
}

func (r *queueRepo) Delete(ctx context.Context, id uuid.UUID) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM queues WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete queue: %w", err)
	}
	return nil
}

func (r *queueRepo) List(ctx context.Context, tenantID string) ([]*domain.Queue, error) {
	query := `SELECT id, name, description, tenant_id, max_workers, rate_limit, created_at, updated_at FROM queues WHERE tenant_id = $1 ORDER BY created_at DESC`

	rows, err := r.pool.Query(ctx, query, tenantID)
	if err != nil {
		return nil, fmt.Errorf("list queues: %w", err)
	}
	defer rows.Close()

	queues := make([]*domain.Queue, 0)
	for rows.Next() {
		queue := &domain.Queue{}
		err := rows.Scan(
			&queue.ID, &queue.Name, &queue.Description, &queue.TenantID,
			&queue.MaxWorkers, &queue.RateLimit, &queue.CreatedAt, &queue.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("scan queue: %w", err)
		}
		queues = append(queues, queue)
	}
	return queues, nil
}
