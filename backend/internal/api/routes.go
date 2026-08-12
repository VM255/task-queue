package api

import (
	"github.com/gin-gonic/gin"

	"taskflow/backend/internal/infrastructure"
	"taskflow/backend/internal/service"
)

// RegisterRoutes sets up all API endpoints
func RegisterRoutes(
	router *gin.Engine,
	jobService service.JobService,
	queueService service.QueueService,
	workerService service.WorkerService,
	wsHub *infrastructure.WebSocketHub,
) {
	v1 := router.Group("/api/v1")

	// Jobs
	jobs := v1.Group("/jobs")
	{
		jobs.POST("", createJobHandler(jobService, wsHub))
		jobs.GET("", listJobsHandler(jobService))
		jobs.GET("/:id", getJobHandler(jobService))
		jobs.POST("/:id/cancel", cancelJobHandler(jobService, wsHub))
		jobs.POST("/:id/retry", retryJobHandler(jobService, wsHub))
	}

	// Queues
	queues := v1.Group("/queues")
	{
		queues.POST("", createQueueHandler(queueService))
		queues.GET("", listQueuesHandler(queueService))
		queues.GET("/:id", getQueueHandler(queueService))
		queues.GET("/:id/stats", getQueueStatsHandler(queueService))
		queues.PUT("/:id", updateQueueHandler(queueService))
		queues.DELETE("/:id", deleteQueueHandler(queueService))
	}

	// Workers
	workers := v1.Group("/workers")
	{
		workers.GET("", listWorkersHandler(workerService))
		workers.GET("/:id", getWorkerHandler(workerService))
		workers.POST("/:id/heartbeat", workerHeartbeatHandler(workerService))
	}

	// Stats
	v1.GET("/stats", getStatsHandler(jobService))

	// WebSocket
	router.GET("/ws", wsHub.HandleWebSocket)

	// DAGs
	dags := v1.Group("/dags")
	{
		dags.POST("", createDAGHandler())
		dags.GET("", listDAGsHandler())
		dags.POST("/:id/execute", executeDAGHandler())
	}
}
