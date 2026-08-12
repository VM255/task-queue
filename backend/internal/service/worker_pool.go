package service

import (
	"context"
	"fmt"
	"os"
	"runtime"
	"sync"
	"time"

	"github.com/google/uuid"

	"taskflow/backend/internal/domain"
	"taskflow/backend/internal/infrastructure"
	"taskflow/backend/internal/repository"
)

// WorkerPool manages a pool of goroutines that process jobs
// LEARNING: This is the heart of the distributed task queue
// It demonstrates Go's concurrency primitives: goroutines, channels, select, sync

type WorkerPool struct {
	// Configuration
	concurrency  int
	pollInterval time.Duration
	jobRepo      repository.JobRepository
	queueRepo    repository.QueueRepository

	// Concurrency control
	// LEARNING: sync.WaitGroup waits for a collection of goroutines to finish
	wg sync.WaitGroup

	// LEARNING: channels are typed conduits for goroutine communication
	jobs    chan *domain.Job      // Jobs ready for processing
	results chan *domain.JobResult // Completed job results
	done    chan struct{}         // Signal to stop all workers

	// Worker identification
	workerID string
	hostname string
	pid      int

	// Metrics
	processedCount int64
	failedCount    int64
	mu             sync.RWMutex // LEARNING: RWMutex allows multiple readers or one writer
}

// NewWorkerPool creates a new worker pool
// LEARNING: Constructor pattern in Go - explicit, no magic
func NewWorkerPool(
	concurrency int,
	jobRepo repository.JobRepository,
	queueRepo repository.QueueRepository,
	pollInterval time.Duration,
) *WorkerPool {
	if concurrency <= 0 {
		concurrency = runtime.NumCPU() // Default to CPU count
	}
	if pollInterval <= 0 {
		pollInterval = 5 * time.Second
	}

	hostname, _ := os.Hostname()

	return &WorkerPool{
		concurrency:  concurrency,
		pollInterval: pollInterval,
		jobRepo:      jobRepo,
		queueRepo:    queueRepo,
		jobs:         make(chan *domain.Job, concurrency*2), // Buffered channel for backpressure
		results:      make(chan *domain.JobResult, concurrency),
		done:         make(chan struct{}),
		workerID:     fmt.Sprintf("%s-%d-%s", hostname, os.Getpid(), uuid.New().String()[:8]),
		hostname:     hostname,
		pid:          os.Getpid(),
	}
}

// Start begins the worker pool
// LEARNING: This launches the main orchestration goroutine
func (wp *WorkerPool) Start(ctx context.Context) {
	infrastructure.Logger.Info("Worker pool starting",
		"worker_id", wp.workerID,
		"concurrency", wp.concurrency,
		"hostname", wp.hostname,
	)

	// Start worker goroutines
	// LEARNING: We spawn N worker goroutines, each pulling from the same jobs channel
	for i := 0; i < wp.concurrency; i++ {
		wp.wg.Add(1)
		go wp.worker(ctx, i)
	}

	// Start the job fetcher
	// LEARNING: Separate goroutine for polling database
	wp.wg.Add(1)
	go wp.fetcher(ctx)

	// Start the result processor
	wp.wg.Add(1)
	go wp.resultProcessor(ctx)

	// Start heartbeat
	wp.wg.Add(1)
	go wp.heartbeat(ctx)

	// Wait for shutdown signal
	<-wp.done
	infrastructure.Logger.Info("Worker pool shutting down", "worker_id", wp.workerID)
}

// Shutdown gracefully stops the worker pool
// LEARNING: context.WithTimeout creates a deadline for graceful shutdown
func (wp *WorkerPool) Shutdown(ctx context.Context) error {
	close(wp.done)

	// Wait for all goroutines with timeout
	done := make(chan struct{})
	go func() {
		wp.wg.Wait()
		close(done)
	}()

	select {
	case <-done:
		return nil
	case <-ctx.Done():
		return fmt.Errorf("shutdown timed out: %w", ctx.Err())
	}
}

// fetcher polls the database for new jobs and sends them to workers
// LEARNING: This demonstrates the producer pattern with channels
func (wp *WorkerPool) fetcher(ctx context.Context) {
	defer wp.wg.Done()

	// For demo, we listen to all queues
	queueIDs := []string{"11111111-1111-1111-1111-111111111111"}

	ticker := time.NewTicker(wp.pollInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-wp.done:
			return
		case <-ticker.C:
			// Poll for next available job
			// LEARNING: ClaimNextJob uses SKIP LOCKED for distributed safety
			job, err := wp.jobRepo.ClaimNextJob(ctx, wp.workerID, queueIDs)
			if err != nil {
				infrastructure.Logger.Error("Failed to claim job", "error", err)
				continue
			}
			if job == nil {
				continue // No jobs available
			}

			infrastructure.Logger.Info("Claimed job",
				"job_id", job.ID,
				"type", job.Type,
				"worker", wp.workerID,
			)

			// Send to workers
			// LEARNING: select with default prevents blocking if channel is full
			select {
			case wp.jobs <- job:
				// Job sent successfully
			case <-ctx.Done():
				// Release job back to queue
				_ = wp.jobRepo.ReleaseJob(ctx, job.ID, wp.workerID)
				return
			case <-wp.done:
				_ = wp.jobRepo.ReleaseJob(ctx, job.ID, wp.workerID)
				return
			default:
				// Channel full, release job for other workers
				infrastructure.Logger.Warn("Job channel full, releasing job", "job_id", job.ID)
				_ = wp.jobRepo.ReleaseJob(ctx, job.ID, wp.workerID)
			}
		}
	}
}

// worker processes jobs from the jobs channel
// LEARNING: This is the consumer pattern - multiple goroutines reading from one channel
func (wp *WorkerPool) worker(ctx context.Context, id int) {
	defer wp.wg.Done()

	workerName := fmt.Sprintf("worker-%d-%s", id, wp.workerID)
	infrastructure.Logger.Info("Worker started", "worker", workerName)

	for {
		select {
		case <-ctx.Done():
			return
		case <-wp.done:
			return
		case job := <-wp.jobs:
			// Process the job
			result := wp.processJob(ctx, job, workerName)

			// Send result
			select {
			case wp.results <- result:
			case <-ctx.Done():
				return
			case <-wp.done:
				return
			}
		}
	}
}

// processJob executes the actual job logic
// LEARNING: This is where you'd integrate with external systems
func (wp *WorkerPool) processJob(ctx context.Context, job *domain.Job, workerName string) *domain.JobResult {
	startTime := time.Now()

	infrastructure.Logger.Info("Processing job",
		"job_id", job.ID,
		"type", job.Type,
		"worker", workerName,
	)

	// Simulate work based on job type
	// LEARNING: In production, you'd dispatch to actual handlers
	var err error
	switch job.Type {
	case "email":
		err = wp.handleEmail(ctx, job)
	case "webhook":
		err = wp.handleWebhook(ctx, job)
	case "compute":
		err = wp.handleCompute(ctx, job)
	case "report":
		err = wp.handleReport(ctx, job)
	case "cleanup":
		err = wp.handleCleanup(ctx, job)
	default:
		// Generic handler - simulate processing
		time.Sleep(100 * time.Millisecond)
	}

	execTime := time.Since(startTime)

	result := &domain.JobResult{
		Metrics: domain.JobMetrics{
			ExecutionTimeMs: execTime.Milliseconds(),
			RetryCount:      job.RetryCount,
		},
	}

	if err != nil {
		result.Success = false
		result.Error = err.Error()
		infrastructure.Logger.Error("Job failed",
			"job_id", job.ID,
			"error", err,
			"duration", execTime,
		)
	} else {
		result.Success = true
		result.Output = []byte(`{"status":"ok"}`)
		infrastructure.Logger.Info("Job completed",
			"job_id", job.ID,
			"duration", execTime,
		)
	}

	return result
}

// resultProcessor handles completed jobs
func (wp *WorkerPool) resultProcessor(ctx context.Context) {
	defer wp.wg.Done()

	for {
		select {
		case <-ctx.Done():
			return
		case <-wp.done:
			return
		case result := <-wp.results:
			// In a real implementation, we'd update the job in DB
			// For demo, just log it
			if result.Success {
				wp.mu.Lock()
				wp.processedCount++
				wp.mu.Unlock()
			} else {
				wp.mu.Lock()
				wp.failedCount++
				wp.mu.Unlock()
			}
		}
	}
}

// heartbeat sends periodic health updates
func (wp *WorkerPool) heartbeat(ctx context.Context) {
	defer wp.wg.Done()

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-wp.done:
			return
		case <-ticker.C:
			wp.mu.RLock()
			processed := wp.processedCount
			failed := wp.failedCount
			wp.mu.RUnlock()

			infrastructure.Logger.Info("Worker heartbeat",
				"worker_id", wp.workerID,
				"processed", processed,
				"failed", failed,
			)
		}
	}
}

// Job handlers - simulate real work
func (wp *WorkerPool) handleEmail(ctx context.Context, job *domain.Job) error {
	// Simulate email sending
	time.Sleep(200 * time.Millisecond)
	return nil
}

func (wp *WorkerPool) handleWebhook(ctx context.Context, job *domain.Job) error {
	// Simulate HTTP webhook call
	time.Sleep(150 * time.Millisecond)
	return nil
}

func (wp *WorkerPool) handleCompute(ctx context.Context, job *domain.Job) error {
	// Simulate CPU-intensive work
	time.Sleep(500 * time.Millisecond)
	return nil
}

func (wp *WorkerPool) handleReport(ctx context.Context, job *domain.Job) error {
	// Simulate report generation
	time.Sleep(300 * time.Millisecond)
	return nil
}

func (wp *WorkerPool) handleCleanup(ctx context.Context, job *domain.Job) error {
	// Simulate cleanup operations
	time.Sleep(100 * time.Millisecond)
	return nil
}
