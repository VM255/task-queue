# Go End-to-End Learning Guide

## Week 1: Go Fundamentals

### Day 1: Getting Started
- Install Go 1.22+ from https://golang.org/dl
- Set up GOPATH and GOROOT
- Understand `go mod init`, `go get`, `go run`, `go build`
- **Exercise**: Create a simple CLI that prints "Hello, TaskFlow!"

### Day 2: Types, Variables, and Control Flow
```go
// Go is statically typed but has type inference
name := "TaskFlow"  // inferred as string
var count int = 42   // explicit type

// No while loop, only for
for i := 0; i < 10; i++ { }
for condition { }  // while-like
for { }           // infinite loop

// Switch without break needed!
switch status {
case "pending":
    // auto-breaks
case "running":
}
```

### Day 3: Functions and Methods
```go
// Multiple returns - Go's error handling pattern
func divide(a, b float64) (float64, error) {
    if b == 0 {
        return 0, errors.New("division by zero")
    }
    return a / b, nil
}

// Named return values
func stats() (pending int, running int) {
    pending = 10
    running = 5
    return // naked return - returns named values
}

// Methods (receiver functions)
func (j *Job) IsRetryable() bool {
    return j.RetryCount < j.MaxRetries
}
```

### Day 4: Structs and Interfaces
```go
// Structs (no classes!)
type Job struct {
    ID     uuid.UUID
    Status string
}

// Interfaces are implicit - any type with these methods implements it
type Repository interface {
    Create(ctx context.Context, job *Job) error
    GetByID(ctx context.Context, id uuid.UUID) (*Job, error)
}

// No "implements" keyword needed!
type jobRepo struct { /* ... */ }
func (r *jobRepo) Create(ctx context.Context, job *Job) error { /* ... */ }
func (r *jobRepo) GetByID(ctx context.Context, id uuid.UUID) (*Job, error) { /* ... */ }
// jobRepo now automatically implements Repository!
```

### Day 5: Pointers vs Values
```go
// Value receiver - copies the struct
func (j Job) String() string { return j.Name }

// Pointer receiver - modifies original
func (j *Job) MarkCompleted() { j.Status = "completed" }

// Rule of thumb: Use pointers for mutability and large structs
```

## Week 2: Concurrency (Go's Superpower)

### Day 6: Goroutines
```go
// Lightweight threads managed by Go runtime
// Not OS threads - multiplexed onto fewer OS threads

go func() {
    fmt.Println("Running in background")
}()

// Main goroutine continues immediately
fmt.Println("Main continues")
```

### Day 7: Channels
```go
// Channels are typed conduits for goroutine communication
jobs := make(chan *Job, 100)     // Buffered channel (capacity 100)
results := make(chan *JobResult) // Unbuffered (synchronous)

// Send
case jobs <- job:
    // sent successfully
case <-time.After(100 * time.Millisecond):
    // timeout - channel full

// Receive
job := <-jobs

// Close channel (no more sends allowed)
close(jobs)
```

### Day 8: Select Statement
```go
// Like switch but for channels
select {
case job := <-jobs:
    process(job)
case result := <-results:
    handle(result)
case <-ctx.Done():
    return // Context cancelled
case <-time.After(30 * time.Second):
    return // Timeout
}
```

### Day 9: Sync Primitives
```go
// WaitGroup - wait for goroutines to finish
var wg sync.WaitGroup
for i := 0; i < 10; i++ {
    wg.Add(1)
    go func() {
        defer wg.Done()
        work()
    }()
}
wg.Wait()

// Mutex - mutual exclusion
var mu sync.Mutex
counter := 0
mu.Lock()
counter++
mu.Unlock()

// RWMutex - multiple readers, single writer
var rwmu sync.RWMutex
rwmu.RLock()  // Many goroutines can read
value := data
rwmu.RUnlock()

rwmu.Lock()   // Only one writer
data = newValue
rwmu.Unlock()
```

### Day 10: Context Package
```go
// Context carries deadlines, cancellation signals, and request-scoped values
ctx, cancel := context.WithCancel(context.Background())
defer cancel()

// With timeout
ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
defer cancel()

// Pass through entire call chain
func handler(ctx context.Context, req Request) {
    db.Query(ctx, "SELECT ...")  // DB respects context cancellation
}
```

## Week 3: Advanced Patterns

### Day 11: Worker Pool Pattern
```go
type Pool struct {
    workers int
    jobs    chan Job
    wg      sync.WaitGroup
}

func (p *Pool) Start() {
    for i := 0; i < p.workers; i++ {
        p.wg.Add(1)
        go p.worker(i)
    }
}

func (p *Pool) worker(id int) {
    defer p.wg.Done()
    for job := range p.jobs {
        process(job)
    }
}
```

### Day 12: Pipeline Pattern
```go
// Chain channels together
func generator(nums ...int) <-chan int {
    out := make(chan int)
    go func() {
        for _, n := range nums {
            out <- n
        }
        close(out)
    }()
    return out
}

func square(in <-chan int) <-chan int {
    out := make(chan int)
    go func() {
        for n := range in {
            out <- n * n
        }
        close(out)
    }()
    return out
}

// Usage
nums := generator(2, 3, 4)
squares := square(nums)
for s := range squares {
    fmt.Println(s) // 4, 9, 16
}
```

### Day 13: Error Handling Best Practices
```go
// Wrap errors with context
if err != nil {
    return fmt.Errorf("create job: %w", err)
}

// Check error types
if errors.Is(err, sql.ErrNoRows) {
    return ErrNotFound
}

// Sentinel errors
var ErrNotFound = errors.New("not found")
var ErrRetryable = errors.New("retryable error")

// Custom error types
type ValidationError struct {
    Field   string
    Message string
}
func (e *ValidationError) Error() string {
    return fmt.Sprintf("validation failed: %s - %s", e.Field, e.Message)
}
```

### Day 14: Testing
```go
// Table-driven tests (idiomatic Go)
func TestJobIsRetryable(t *testing.T) {
    tests := []struct {
        name     string
        job      Job
        expected bool
    }{
        {"fresh job", Job{RetryCount: 0, MaxRetries: 3}, true},
        {"max retries", Job{RetryCount: 3, MaxRetries: 3}, false},
        {"cancelled", Job{Status: "cancelled", RetryCount: 0, MaxRetries: 3}, false},
    }

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            got := tt.job.IsRetryable()
            if got != tt.expected {
                t.Errorf("IsRetryable() = %v, want %v", got, tt.expected)
            }
        })
    }
}
```

## Week 4: Production Patterns

### Day 15: Clean Architecture
```
backend/
├── cmd/          # Entry points (main.go)
├── internal/     # Private code
│   ├── api/      # HTTP handlers
│   ├── domain/   # Business entities
│   ├── repository/ # Data access
│   ├── service/  # Business logic
│   └── infrastructure/ # Config, logging
└── pkg/          # Public shared packages
```

### Day 16: Dependency Injection
```go
// Wire dependencies explicitly - no magic
func main() {
    db := repository.NewPostgresPool(ctx, config.DatabaseURL)
    jobRepo := repository.NewJobRepository(db)
    queueRepo := repository.NewQueueRepository(db)
    jobService := service.NewJobService(jobRepo, queueRepo)
    server := api.NewServer(jobService)
    server.Run()
}
```

### Day 17: Graceful Shutdown
```go
sigChan := make(chan os.Signal, 1)
signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

<-sigChan // Block until signal

// Shutdown with timeout
ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
defer cancel()

server.Shutdown(ctx)
db.Close()
```

### Day 18: Structured Logging with Zap
```go
logger, _ := zap.NewProduction()
defer logger.Sync()

logger.Info("Job created",
    zap.String("job_id", job.ID.String()),
    zap.String("type", job.Type),
    zap.Int("priority", int(job.Priority)),
)
```

### Day 19: Metrics with Prometheus
```go
var httpRequests = promauto.NewCounterVec(
    prometheus.CounterOpts{
        Name: "http_requests_total",
        Help: "Total HTTP requests",
    },
    []string{"method", "path", "status"},
)

httpRequests.WithLabelValues("GET", "/jobs", "200").Inc()
```

### Day 20: gRPC Basics
```go
// Define in .proto, generate with protoc
service TaskFlow {
    rpc SubmitJob(SubmitJobRequest) returns (JobResponse);
}

// Server implementation
type server struct {
    pb.UnimplementedTaskFlowServer
}

func (s *server) SubmitJob(ctx context.Context, req *pb.SubmitJobRequest) (*pb.JobResponse, error) {
    // Process request
    return &pb.JobResponse{Id: "123", Status: "pending"}, nil
}
```

## Key Go Idioms

1. **Accept interfaces, return structs** - Design flexible APIs
2. **Make the zero value useful** - `var m map[string]int` is nil but safe to read
3. **Return errors, don't panic** - Only panic for unrecoverable errors
4. **Defer for cleanup** - `defer file.Close()` right after opening
5. **Channels for sharing, mutexes for state** - Choose the right primitive
6. **Composition over inheritance** - Embed types, don't inherit
7. **Explicit is better than implicit** - No hidden magic

## Resources

- **Tour of Go**: https://tour.golang.org
- **Effective Go**: https://golang.org/doc/effective_go
- **Go by Example**: https://gobyexample.com
- **100 Go Mistakes**: https://100go.co
- **Ultimate Go**: https://github.com/ardanlabs/gotraining
