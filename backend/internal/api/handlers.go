package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"taskflow/backend/internal/domain"
	"taskflow/backend/internal/infrastructure"
	"taskflow/backend/internal/service"
)

func createJobHandler(jobService service.JobService, wsHub *infrastructure.WebSocketHub) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req service.CreateJobRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		job, err := jobService.CreateJob(c.Request.Context(), req)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		wsHub.BroadcastJobUpdate(job.ID.String(), string(job.Status), job)
		c.JSON(http.StatusCreated, job)
	}
}

func listJobsHandler(jobService service.JobService) gin.HandlerFunc {
	return func(c *gin.Context) {
		filter := domain.JobFilter{Limit: 20, Offset: 0}

		if status := c.Query("status"); status != "" {
			s := domain.JobStatus(status)
			filter.Status = &s
		}
		if queueID := c.Query("queue_id"); queueID != "" {
			qid, err := uuid.Parse(queueID)
			if err == nil {
				filter.QueueID = &qid
			}
		}

		jobs, total, err := jobService.ListJobs(c.Request.Context(), filter)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"data":  jobs,
			"total": total,
			"limit": filter.Limit,
			"offset": filter.Offset,
		})
	}
}

func getJobHandler(jobService service.JobService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid job id"})
			return
		}

		job, err := jobService.GetJob(c.Request.Context(), id)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, job)
	}
}

func cancelJobHandler(jobService service.JobService, wsHub *infrastructure.WebSocketHub) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid job id"})
			return
		}

		if err := jobService.CancelJob(c.Request.Context(), id); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		wsHub.BroadcastJobUpdate(id.String(), "cancelled", nil)
		c.JSON(http.StatusOK, gin.H{"status": "cancelled"})
	}
}

func retryJobHandler(jobService service.JobService, wsHub *infrastructure.WebSocketHub) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid job id"})
			return
		}

		job, err := jobService.RetryJob(c.Request.Context(), id)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		wsHub.BroadcastJobUpdate(job.ID.String(), string(job.Status), job)
		c.JSON(http.StatusOK, job)
	}
}

func createQueueHandler(queueService service.QueueService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req struct {
			Name        string `json:"name" binding:"required"`
			Description string `json:"description"`
			MaxWorkers  int    `json:"max_workers"`
			RateLimit   int    `json:"rate_limit"`
			TenantID    string `json:"tenant_id"`
		}

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		queue, err := queueService.CreateQueue(c.Request.Context(), req.Name, req.Description, req.TenantID, req.MaxWorkers, req.RateLimit)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusCreated, queue)
	}
}

func listQueuesHandler(queueService service.QueueService) gin.HandlerFunc {
	return func(c *gin.Context) {
		tenantID := c.Query("tenant_id")
		if tenantID == "" {
			tenantID = "default"
		}

		queues, err := queueService.ListQueues(c.Request.Context(), tenantID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, queues)
	}
}

func getQueueHandler(queueService service.QueueService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid queue id"})
			return
		}

		queue, err := queueService.GetQueue(c.Request.Context(), id)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, queue)
	}
}

func getQueueStatsHandler(queueService service.QueueService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid queue id"})
			return
		}

		stats, err := queueService.GetQueueStats(c.Request.Context(), id)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, stats)
	}
}

func updateQueueHandler(queueService service.QueueService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid queue id"})
			return
		}

		var queue domain.Queue
		if err := c.ShouldBindJSON(&queue); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		queue.ID = id

		if err := queueService.UpdateQueue(c.Request.Context(), &queue); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, queue)
	}
}

func deleteQueueHandler(queueService service.QueueService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid queue id"})
			return
		}

		if err := queueService.DeleteQueue(c.Request.Context(), id); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.Status(http.StatusNoContent)
	}
}

func listWorkersHandler(workerService service.WorkerService) gin.HandlerFunc {
	return func(c *gin.Context) {
		workers, err := workerService.GetWorkers(c.Request.Context())
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, workers)
	}
}

func getWorkerHandler(workerService service.WorkerService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		worker, err := workerService.GetWorker(c.Request.Context(), id)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, worker)
	}
}

func workerHeartbeatHandler(workerService service.WorkerService) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		if err := workerService.Heartbeat(c.Request.Context(), id); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	}
}

func getStatsHandler(jobService service.JobService) gin.HandlerFunc {
	return func(c *gin.Context) {
		stats, err := jobService.GetStats(c.Request.Context())
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, stats)
	}
}

func createDAGHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusCreated, gin.H{"message": "DAG created"})
	}
}

func listDAGsHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, []gin.H{})
	}
}

func executeDAGHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusAccepted, gin.H{"message": "DAG execution started"})
	}
}
