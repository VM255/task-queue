# TaskFlow Architecture

## System Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   React UI      │     │   React UI      │     │   React UI      │
│   (Dashboard)     │     │   (Jobs Page)   │     │   (Workers)     │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │ HTTP/WebSocket
                                 ▼
                    ┌─────────────────────────┐
                    │    Load Balancer      │
                    │    (Nginx/ALB)        │
                    └───────────┬───────────┘
                                │
              ┌─────────────────┼─────────────────┐
              │                 │                 │
              ▼                 ▼                 ▼
    ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
    │   API Server 1    │ │   API Server 2    │ │   API Server 3    │
    │   (Gin HTTP)      │ │   (Gin HTTP)      │ │   (Gin HTTP)      │
    │   (gRPC)          │ │   (gRPC)          │ │   (gRPC)          │
    │   (WebSocket)     │ │   (WebSocket)     │ │   (WebSocket)     │
    └────────┬────────┘ └────────┬────────┘ └────────┬────────┘
             │                   │                   │
             └───────────────────┼───────────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │    Postgres Cluster     │
                    │    (Primary + Replicas) │
                    │    ┌─────────────┐      │
                    │    │  Jobs Table │      │
                    │    │  Queues     │      │
                    │    │  Workers    │      │
                    │    │  DAGs       │      │
                    │    │  Metrics    │      │
                    │    └─────────────┘      │
                    └─────────────────────────┘
                                 ▲
              ┌─────────────────┼─────────────────┐
              │                 │                 │
              ▼                 ▼                 ▼
    ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
    │   Worker Pool 1   │ │   Worker Pool 2   │ │   Worker Pool 3   │
    │   (Goroutines)    │ │   (Goroutines)    │ │   (Goroutines)    │
    │   ┌───────────┐   │ │   ┌───────────┐   │ │   ┌───────────┐   │
    │   │ Claim Job │   │ │   │ Claim Job │   │ │   │ Claim Job │   │
    │   │ Process   │   │ │   │ Process   │   │ │   │ Process   │   │
    │   │ Update    │   │ │   │ Update    │   │ │   │ Update    │   │
    │   └───────────┘   │ │   └───────────┘   │ │   └───────────┘   │
    └─────────────────┘ └─────────────────┘ └─────────────────┘
```

## Component Details

### API Server (Gin)
- **Responsibility**: HTTP REST API, gRPC, WebSocket hub
- **Scaling**: Horizontal (stateless, shared nothing)
- **Key Features**:
  - Request validation with struct tags
  - Prometheus metrics middleware
  - CORS for frontend communication
  - Graceful shutdown on SIGTERM

### Worker Pool
- **Responsibility**: Background job processing
- **Scaling**: Horizontal (each instance is independent)
- **Key Features**:
  - Postgres SKIP LOCKED for distributed claiming
  - Configurable concurrency via goroutines
  - Exponential backoff for retries
  - Dead letter queue after max retries

### Database (Postgres)
- **Responsibility**: Persistent storage, queue coordination
- **Key Features**:
  - Advisory locks for distributed locking
  - JSONB for flexible job payloads
  - Partial indexes for performance
  - TimescaleDB extension for metrics

## Data Flow

### Job Submission
```
Client → API Server → Job Service → Job Repository → Postgres
                    ↓
              WebSocket Broadcast → All Connected Clients
```

### Job Processing
```
Worker Pool → Claim Job (SKIP LOCKED) → Process → Update Status
    ↑                                              ↓
    └────────────── Poll Every 5s ←────────────────┘
```

### Real-time Updates
```
Job Status Change → WebSocket Hub → Broadcast to All Clients
```

## Concurrency Model

### Goroutine Strategy
- **1 fetcher goroutine** per worker pool instance
- **N worker goroutines** (configurable, default = CPU count)
- **1 result processor goroutine**
- **1 heartbeat goroutine**

### Channel Strategy
- `jobs` channel: Buffered, size = concurrency * 2
- `results` channel: Buffered, size = concurrency
- `done` channel: Unbuffered, signals shutdown

### Database Concurrency
- `FOR UPDATE SKIP LOCKED`: Prevents worker contention
- `pg_advisory_lock`: For DAG execution coordination
- Connection pool: 25 max, 5 min connections

## Scaling Considerations

### Vertical Scaling
- Increase worker concurrency (more goroutines)
- Larger connection pool
- More CPU for compute-intensive jobs

### Horizontal Scaling
- Run multiple API server instances behind load balancer
- Run multiple worker instances (they coordinate via DB)
- Read replicas for job listing queries

### Database Scaling
- Partition jobs table by tenant_id
- Archive completed jobs to cold storage
- Use TimescaleDB for metrics hypertables
