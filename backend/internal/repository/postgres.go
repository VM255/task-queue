package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// LEARNING: pgx is the fastest Postgres driver for Go, faster than database/sql
// It supports connection pooling, prepared statements, and async notifications

// NewPostgresPool creates a connection pool with optimized settings
// LEARNING: Connection pooling is critical for high-throughput applications
func NewPostgresPool(ctx context.Context, databaseURL string) (*pgxpool.Pool, error) {
	// LEARNING: pgxpool.Config allows fine-tuning pool behavior
	config, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, fmt.Errorf("parse config: %w", err)
	}

	// Pool tuning for production workloads
	config.MaxConns = 25                    // Max connections in pool
	config.MinConns = 5                     // Keep warm connections ready
	config.MaxConnLifetime = time.Hour      // Recycle connections periodically
	config.MaxConnIdleTime = 30 * time.Minute
	config.HealthCheckPeriod = 5 * time.Minute

	// LEARNING: pgxpool.New creates the pool and verifies connectivity
	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, fmt.Errorf("create pool: %w", err)
	}

	// Verify connection
	if err := pool.Ping(ctx); err != nil {
		return nil, fmt.Errorf("ping database: %w", err)
	}

	return pool, nil
}
