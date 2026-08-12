# TaskFlow API Documentation

## REST API

### Jobs

#### Create Job
```http
POST /api/v1/jobs
Content-Type: application/json

{
  "queue_id": "uuid",
  "name": "Send Welcome Email",
  "type": "email",
  "payload": {"to": "user@example.com"},
  "priority": 10,
  "max_retries": 3
}

Response: 201 Created
{
  "id": "uuid",
  "queue_id": "uuid",
  "name": "Send Welcome Email",
  "type": "email",
  "status": "pending",
  "priority": 10,
  "max_retries": 3,
  "retry_count": 0,
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

#### List Jobs
```http
GET /api/v1/jobs?status=pending&limit=20&offset=0

Response: 200 OK
{
  "data": [...],
  "total": 100,
  "limit": 20,
  "offset": 0
}
```

#### Get Job
```http
GET /api/v1/jobs/{id}

Response: 200 OK
{...job object...}
```

#### Cancel Job
```http
POST /api/v1/jobs/{id}/cancel

Response: 200 OK
{"status": "cancelled"}
```

#### Retry Job
```http
POST /api/v1/jobs/{id}/retry

Response: 200 OK
{...updated job object...}
```

### Queues

#### Create Queue
```http
POST /api/v1/queues
{
  "name": "emails",
  "description": "Email processing queue",
  "max_workers": 10,
  "rate_limit": 100
}
```

#### List Queues
```http
GET /api/v1/queues?tenant_id=default
```

#### Get Queue Stats
```http
GET /api/v1/queues/{id}/stats

Response:
{
  "queue_id": "uuid",
  "queue_name": "emails",
  "pending_count": 12,
  "running_count": 3,
  "completed_count": 45,
  "failed_count": 2,
  "avg_wait_time_ms": 150,
  "avg_exec_time_ms": 2300,
  "throughput_per_min": 15.5
}
```

### Workers

#### List Workers
```http
GET /api/v1/workers
```

#### Worker Heartbeat
```http
POST /api/v1/workers/{id}/heartbeat
```

### Stats

#### System Stats
```http
GET /api/v1/stats

Response:
{
  "pending": 10,
  "running": 3,
  "completed": 45,
  "failed": 2,
  "dead_letter": 1,
  "total": 61
}
```

## WebSocket API

### Connection
```javascript
const ws = new WebSocket('ws://localhost:8080/ws');
```

### Message Types

#### Job Update
```json
{
  "type": "job_update",
  "job_id": "uuid",
  "status": "running",
  "data": {...},
  "time": 1704067200
}
```

#### Stats Update
```json
{
  "type": "stats",
  "data": {
    "pending": 10,
    "running": 3,
    ...
  },
  "time": 1704067200
}
```

## gRPC API

### Proto Definition
```protobuf
service TaskFlow {
  rpc SubmitJob(SubmitJobRequest) returns (JobResponse);
  rpc GetJobStatus(JobStatusRequest) returns (JobStatusResponse);
  rpc StreamJobUpdates(JobStreamRequest) returns (stream JobUpdate);
}
```

### Client Example (Go)
```go
conn, err := grpc.Dial("localhost:50051", grpc.WithInsecure())
if err != nil { log.Fatal(err) }
defer conn.Close()

client := pb.NewTaskFlowClient(conn)
resp, err := client.SubmitJob(ctx, &pb.SubmitJobRequest{
    QueueId: "uuid",
    Name:    "Test Job",
    Type:    "email",
})
```

## Metrics

Prometheus metrics exposed at `/metrics`:

- `taskflow_http_requests_total` - HTTP request counter
- `taskflow_http_request_duration_seconds` - Request latency histogram
- `taskflow_jobs_processed_total` - Jobs processed counter
- `taskflow_jobs_failed_total` - Failed jobs counter
- `taskflow_workers_active` - Active workers gauge
