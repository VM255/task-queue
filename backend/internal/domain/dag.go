package domain

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// DAG (Directed Acyclic Graph) represents a workflow of dependent jobs
// LEARNING: This is advanced - implementing workflow orchestration with dependency graphs
type DAG struct {
	ID          uuid.UUID   `json:"id" db:"id"`
	Name        string      `json:"name" db:"name"`
	Description string      `json:"description" db:"description"`
	TenantID    string      `json:"tenant_id" db:"tenant_id"`
	Status      DAGStatus   `json:"status" db:"status"`
	Nodes       []DAGNode   `json:"nodes" db:"nodes"`
	Edges       []DAGEdge   `json:"edges" db:"edges"`
	CreatedAt   time.Time   `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at" db:"updated_at"`
}

type DAGStatus string

const (
	DAGStatusActive    DAGStatus = "active"
	DAGStatusPaused    DAGStatus = "paused"
	DAGStatusArchived  DAGStatus = "archived"
)

// DAGNode represents a job template in the workflow
type DAGNode struct {
	ID       string          `json:"id"`       // Client-generated node ID
	Name     string          `json:"name"`
	Type     string          `json:"type"`     // Job type
	Payload  json.RawMessage `json:"payload"`
	Priority JobPriority     `json:"priority"`
	Retries  int             `json:"retries"`
	Timeout  int             `json:"timeout"`  // Seconds
}

// DAGEdge represents a dependency between nodes
type DAGEdge struct {
	From string `json:"from"` // Source node ID
	To   string `json:"to"`   // Target node ID
}

// DAGExecution tracks a running instance of a DAG
type DAGExecution struct {
	ID        uuid.UUID          `json:"id" db:"id"`
	DAGID     uuid.UUID          `json:"dag_id" db:"dag_id"`
	Status    DAGExecutionStatus `json:"status" db:"status"`
	JobMap    map[string]uuid.UUID `json:"job_map"` // node_id -> job_id
	StartedAt *time.Time         `json:"started_at,omitempty" db:"started_at"`
	EndedAt   *time.Time         `json:"ended_at,omitempty" db:"ended_at"`
	CreatedAt time.Time          `json:"created_at" db:"created_at"`
}

type DAGExecutionStatus string

const (
	DAGExecStatusPending   DAGExecutionStatus = "pending"
	DAGExecStatusRunning   DAGExecutionStatus = "running"
	DAGExecStatusCompleted DAGExecutionStatus = "completed"
	DAGExecStatusFailed    DAGExecutionStatus = "failed"
)
