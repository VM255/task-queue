package infrastructure

import (
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

// Task and Queue Metrics
var (
	JobsProcessedTotal = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Name: "taskflow_jobs_processed_total",
			Help: "Total number of processed jobs",
		},
		[]string{"queue_id", "status"},
	)

	JobExecutionDuration = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Name:    "taskflow_job_execution_duration_seconds",
			Help:    "Time taken to execute jobs",
			Buckets: prometheus.DefBuckets,
		},
		[]string{"queue_id", "type"},
	)

	ActiveWorkersGauge = promauto.NewGauge(
		prometheus.GaugeOpts{
			Name: "taskflow_active_workers",
			Help: "Current number of active workers in the worker pool",
		},
	)
)
