# TaskFlow Architecture Flow

This document describes the end-to-end architecture flow of TaskFlow — a distributed task queue and workflow orchestrator built with Go, Postgres, and React.

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients
        UI[React Dashboard]
        CLI[Admin CLI]
        GRPC[gRPC Clients]
    end

    subgraph Edge
        LB[Load Balancer<br/>Nginx / ALB]
    end

    subgraph API["API Server Cluster (Stateless)"]
        API1[Server Instance 1]
        API2[Server Instance 2]
        API3[Server Instance N]
    end

    subgraph Data
        DB[(Postgres Cluster<br/>Primary + Replicas)]
    end

    subgraph Workers["Worker Pool Cluster"]
        W1[Worker Instance 1]
        W2[Worker Instance 2]
        W3[Worker Instance N]
    end

    subgraph Observability
        PROM[Prometheus]
        GRAFANA[Grafana]
    end

    UI -->|HTTP / WebSocket| LB
    CLI -->|HTTP / gRPC| LB
    GRPC -->|gRPC| LB
    LB --> API1 & API2 & API3
    API1 & API2 & API3 -->|SQL| DB
    W1 & W2 & W3 -->|Claim / Update| DB
    API1 & API2 & API3 -->|/metrics| PROM
    W1 & W2 & W3 -->|/metrics| PROM
    PROM --> GRAFANA
```

**Key design points**
- API servers are stateless and horizontally scalable.
- Workers are independent processes that coordinate through Postgres.
- All persistent state lives in Postgres (jobs, queues, workers, DAGs, metrics).
- Prometheus scrapes metrics from both API servers and workers.

---

## 2. Job Lifecycle Flow

```mermaid
stateDiagram-v2
    [*] --> Pending: Submit Job
    Pending --> Running: Worker Claims
    Running --> Completed: Success
    Running --> Failed: Error
    Failed --> Pending: Retry
    Failed --> DeadLetter: Max Retries
    Pending --> Cancelled: User Cancels
    Running --> Cancelled: User Cancels
    Completed --> [*]
    Cancelled --> [*]
    DeadLetter --> [*]
```

**Status transitions**
- `pending` → `running`: a worker claims the job via `FOR UPDATE SKIP LOCKED`.
- `running` → `completed` / `failed`: worker updates status after processing.
- `failed` → `pending`: automatic retry with exponential backoff.
- `failed` → `dead_letter`: retry count exceeds `max_retries`.
- `pending` / `running` → `cancelled`: user invokes cancel endpoint.

---

## 3. Backend Layered Architecture

```mermaid
flowchart LR
    subgraph Entry
        CMD[cmd/server<br/>cmd/worker<br/>cmd/cli]
    end

    subgraph Transport
        HTTP[Gin HTTP Handlers]
        WS[WebSocket Hub]
        RPC[gRPC Server]
    end

    subgraph Application
        SVC[Service Layer<br/>job / queue / worker]
    end

    subgraph Domain
        DOM[Domain Models<br/>Job, Queue, Worker, DAG]
    end

    subgraph Data
        REPO[Repository Layer<br/>Postgres via pgx]
    end

    subgraph Infrastructure
        CFG[Config - Viper]
        LOG[Logging - Zap]
        MET[Metrics - Prometheus]
        DB[(Postgres)]
    end

    CMD --> HTTP & WS & RPC
    HTTP --> SVC
    WS --> SVC
    RPC --> SVC
    SVC --> DOM
    SVC --> REPO
    REPO --> DB
    CMD --> CFG & LOG & MET
```

**Clean architecture principles**
- `domain` sits at the center and has no external dependencies.
- `service` contains business logic and depends only on domain and repository interfaces.
- `repository` implements the interfaces using Postgres.
- `api` and `infrastructure` are adapter layers (HTTP, gRPC, WebSocket, config, logging, metrics).

---

## 4. Job Submission Flow

```mermaid
sequenceDiagram
    autonumber
    actor U as User / Client
    participant UI as React Frontend
    participant API as API Server
    participant JS as JobService
    participant JR as JobRepository
    participant DB as Postgres
    participant WS as WebSocket Hub

    U->>UI: Create job
    UI->>API: POST /api/v1/jobs
    API->>JS: CreateJob(req)
    JS->>JR: Validate queue, build Job
    JR->>DB: INSERT INTO jobs
    DB-->>JR: row inserted
    JR-->>JS: job
    JS-->>API: job
    API-->>UI: 201 Created
    API->>WS: Broadcast job_update
    WS-->>UI: Push job_update
```

---

## 5. Job Processing Flow

```mermaid
sequenceDiagram
    autonumber
    participant WP as Worker Pool
    participant F as Fetcher Goroutine
    participant JR as JobRepository
    participant DB as Postgres
    participant W as Worker Goroutine
    participant RP as Result Processor

    loop Every poll interval
        F->>JR: ClaimNextJob(workerID, queues)
        JR->>DB: SELECT ... FOR UPDATE SKIP LOCKED
        DB-->>JR: next pending job
        JR-->>F: Job
        F->>WP: jobs <- job
    end

    loop Per worker goroutine
        W->>WP: job := <-jobs
        W->>W: processJob(job)
        W->>WP: results <- result
    end

    RP->>WP: result := <-results
    RP->>JR: Update job status / metrics
    JR->>DB: UPDATE jobs
```

**Concurrency inside a worker instance**
- `1 fetcher goroutine` polls Postgres and feeds the `jobs` channel.
- `N worker goroutines` consume from the `jobs` channel (default = CPU count).
- `1 result processor goroutine` writes outcomes back to Postgres.
- `1 heartbeat goroutine` emits health metrics every 30 seconds.

---

## 6. Real-Time Update Flow

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant UI as React Dashboard
    participant API as API Server
    participant WS as WebSocket Hub
    participant DB as Postgres

    U->>UI: Open dashboard
    UI->>API: WSS /ws
    API->>WS: Register connection

    Note over DB,WS: Job status changes
    API->>WS: Broadcast job_update
    WS->>UI: job_update message
    UI->>UI: Update store / re-render
```

---

## 7. Deployment Architecture

```mermaid
flowchart TB
    subgraph K8s
        ING[Ingress / Nginx]
        SVC[Backend Service]
        HPA[Horizontal Pod Autoscaler]

        subgraph API_PODS["API Server Pods"]
            API_POD1[API Pod 1]
            API_POD2[API Pod 2]
        end

        subgraph WORKER_PODS["Worker Pods"]
            WORKER_POD1[Worker Pod 1]
            WORKER_POD2[Worker Pod 2]
        end
    end

    subgraph Data
        PG[(Postgres)]
    end

    subgraph Monitoring
        PROM[Prometheus]
        GRAF[Grafana]
    end

    ING -->|HTTP / WS| SVC
    SVC --> API_POD1 & API_POD2
    HPA --> API_POD1 & API_POD2
    API_POD1 & API_POD2 -->|SQL| PG
    WORKER_POD1 & WORKER_POD2 -->|Claim / Update| PG
    API_POD1 & WORKER_POD1 -->|/metrics| PROM
    PROM --> GRAF
```

---

## 8. Data Model Overview

```mermaid
erDiagram
    JOBS {
        uuid id PK
        uuid queue_id FK
        uuid dag_id
        string name
        string type
        jsonb payload
        string status
        int priority
        int max_retries
        int retry_count
        string worker_id
        timestamp scheduled_at
        timestamp started_at
        timestamp completed_at
        text error
        jsonb result
        string tenant_id
    }

    QUEUES {
        uuid id PK
        string name
        string description
        int max_workers
        int rate_limit
        string tenant_id
    }

    WORKERS {
        uuid id PK
        string worker_id
        string hostname
        string status
        timestamp last_heartbeat
    }

    DAG_EXECUTIONS {
        uuid id PK
        uuid dag_id
        string status
        jsonb job_map
        timestamp started_at
        timestamp ended_at
    }

    QUEUES ||--o{ JOBS : contains
    JOBS ||--o| DAG_EXECUTIONS : belongs_to
```

---

## 9. Communication Summary

| Component | Protocol | Purpose |
|-----------|----------|---------|
| React UI ↔ API Server | HTTP / WebSocket | CRUD, real-time updates |
| gRPC clients ↔ API Server | gRPC | High-throughput job submission |
| CLI ↔ API Server | HTTP / gRPC | Admin operations |
| API Server ↔ Postgres | SQL | Persistent storage |
| Worker ↔ Postgres | SQL | Claim, process, update jobs |
| Prometheus ↔ API / Worker | HTTP /metrics | Metrics scraping |

---

## 10. Scaling Paths

- **Vertical**: increase worker goroutines and connection pool size per instance.
- **Horizontal**: add more API server pods and worker pods; both are stateless.
- **Database**: add read replicas for listing queries; partition `jobs` by `tenant_id`; archive completed jobs to cold storage.
- **Observability**: use TimescaleDB hypertables for metrics retention.
