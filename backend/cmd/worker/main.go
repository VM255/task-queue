package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"taskflow/backend/internal/infrastructure"
	"taskflow/backend/internal/repository"
	"taskflow/backend/internal/service"
)

// LEARNING: Workers are separate processes that consume jobs from the queue
// This allows horizontal scaling - run multiple worker instances
func main() {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	config := infrastructure.LoadConfig()

	// Connect to database
	dbPool, err := repository.NewPostgresPool(ctx, config.DatabaseURL)
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer dbPool.Close()

	jobRepo := repository.NewJobRepository(dbPool)
	queueRepo := repository.NewQueueRepository(dbPool)

	// LEARNING: Worker pool pattern - fixed number of goroutines processing jobs
	// This prevents resource exhaustion from spawning unlimited goroutines
	workerPool := service.NewWorkerPool(
		config.WorkerConcurrency,
		jobRepo,
		queueRepo,
		config.WorkerPollInterval,
	)

	// Start the worker pool
	go workerPool.Start(ctx)

	log.Printf("Worker pool started with %d workers", config.WorkerConcurrency)

	// Wait for shutdown signal
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	<-sigChan
	log.Println("Worker shutting down...")

	// Graceful shutdown with timeout
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer shutdownCancel()

	workerPool.Shutdown(shutdownCtx)
	log.Println("Worker stopped gracefully")
}
