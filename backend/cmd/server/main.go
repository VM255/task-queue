package main

import (
	"context"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"google.golang.org/grpc"

	"taskflow/backend/internal/api"
	"taskflow/backend/internal/infrastructure"
	"taskflow/backend/internal/repository"
	"taskflow/backend/internal/service"
	pb "taskflow/backend/api/proto"
)

// LEARNING: Go programs start in main(). No classes, just functions.
// LEARNING: The init() function runs before main() automatically.
func init() {
	// Set up structured logging
	infrastructure.InitLogger()
}

func main() {
	// LEARNING: context.Context is Go's way of handling cancellation, timeouts, and deadlines
	// It's passed down through the entire call chain instead of using global state
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// LEARNING: Load configuration using Viper (popular Go config library)
	config := infrastructure.LoadConfig()

	// LEARNING: Postgres connection pooling with pgx (faster than database/sql)
	// pgxpool manages a pool of connections automatically
	dbPool, err := repository.NewPostgresPool(ctx, config.DatabaseURL)
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer dbPool.Close()

	// Run migrations
	if err := repository.RunMigrations(config.DatabaseURL); err != nil {
		log.Fatal("Failed to run migrations:", err)
	}

	// LEARNING: Dependency Injection in Go - we wire dependencies manually
	// No Spring-like framework needed; Go prefers explicit wiring
	jobRepo := repository.NewJobRepository(dbPool)
	queueRepo := repository.NewQueueRepository(dbPool)

	// LEARNING: Services contain business logic, repositories handle data access
	jobService := service.NewJobService(jobRepo, queueRepo)
	queueService := service.NewQueueService(queueRepo)
	workerService := service.NewWorkerService(jobRepo)

	// LEARNING: WebSocket hub manages all active connections
	wsHub := infrastructure.NewWebSocketHub()
	go wsHub.Run()

	// LEARNING: Gin is the most popular Go HTTP framework (like Express for Node)
	router := gin.New()
	router.Use(gin.Recovery())
	router.Use(infrastructure.CORSMiddleware())
	router.Use(infrastructure.RequestLogger())
	router.Use(infrastructure.MetricsMiddleware())

	// Register API routes
	api.RegisterRoutes(router, jobService, queueService, workerService, wsHub)

	// Prometheus metrics endpoint
	router.GET("/metrics", gin.WrapH(promhttp.Handler()))

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "healthy", "time": time.Now()})
	})

	// LEARNING: gRPC server for high-performance internal communication
	grpcServer := grpc.NewServer()
	pb.RegisterTaskFlowServer(grpcServer, infrastructure.NewGRPCServer(jobService))

	// LEARNING: Graceful shutdown with signal handling
	// Go uses channels for communication between goroutines, including OS signals
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	// Start HTTP server in a goroutine
	httpServer := &http.Server{
		Addr:         ":" + config.ServerPort,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
	}

	go func() {
		log.Printf("HTTP server starting on port %s", config.ServerPort)
		if err := httpServer.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("HTTP server error:", err)
		}
	}()

	// Start gRPC server in a goroutine
	go func() {
		lis, err := net.Listen("tcp", ":"+config.GRPCPort)
		if err != nil {
			log.Fatal("Failed to listen for gRPC:", err)
		}
		log.Printf("gRPC server starting on port %s", config.GRPCPort)
		if err := grpcServer.Serve(lis); err != nil {
			log.Fatal("gRPC server error:", err)
		}
	}()

	// LEARNING: Block until we receive a shutdown signal
	<-sigChan
	log.Println("Shutdown signal received, gracefully shutting down...")

	// LEARNING: context.WithTimeout creates a deadline for shutdown operations
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()

	if err := httpServer.Shutdown(shutdownCtx); err != nil {
		log.Printf("HTTP server shutdown error: %v", err)
	}

	grpcServer.GracefulStop()
	wsHub.Shutdown()

	log.Println("Server stopped gracefully")
}
