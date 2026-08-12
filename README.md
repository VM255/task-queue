# TaskFlow - Distributed Task Queue & Workflow Orchestrator

A production-grade distributed task queue built with Go, Postgres, and React. 
Learn Go end-to-end while building a monetizable SaaS product.

## 🎯 What You'll Learn

### Go Fundamentals
- Goroutines, channels, select statements
- Interfaces and composition over inheritance
- Error handling patterns (no exceptions!)
- Context package for cancellation/timeout
- Modules and dependency management

### Advanced Go
- gRPC and Protocol Buffers
- Database connection pooling with pgx
- WebSocket real-time communication
- Prometheus metrics and observability
- Clean architecture / hexagonal architecture

### System Design
- Event-driven architecture
- CQRS and Event Sourcing patterns
- Horizontal scaling with Kubernetes
- Database migration strategies

## 🚀 Quick Start

```bash
# 1. Setup environment
cp .env.example .env
make setup

# 2. Start infrastructure
make infra-up

# 3. Run migrations
make migrate

# 4. Start backend
make server

# 5. Start worker (in new terminal)
make worker

# 6. Start frontend (in new terminal)
make frontend
```

## 📁 Architecture

```
backend/
├── cmd/              # Application entry points
│   ├── server/       # HTTP/gRPC/WebSocket API server
│   ├── worker/       # Background job processor
│   └── cli/          # Admin CLI tool
├── internal/         # Private application code
│   ├── api/          # HTTP handlers, middleware, routes
│   ├── domain/       # Business entities (Job, Queue, Worker)
│   ├── repository/   # Database access layer
│   ├── service/      # Business logic
│   ├── infrastructure/ # WebSocket, gRPC, config, logging
│   └── crdt/         # Conflict-free Replicated Data Types
├── pkg/              # Public shared packages
└── migrations/       # Database schema migrations
```

## 💰 Monetization Strategy

- **Free Tier**: 1,000 jobs/month, 1 worker, 7-day retention
- **Pro ($49/mo)**: 100,000 jobs/month, 10 workers, 30-day retention, priority support
- **Enterprise ($299/mo)**: Unlimited jobs, unlimited workers, SSO, audit logs, SLA

## 📚 Learning Path

1. **Week 1**: Go basics → Read `docs/GOLANG_GUIDE.md`
2. **Week 2**: Database layer → Implement repository pattern
3. **Week 3**: API layer → Build REST and gRPC endpoints
4. **Week 4**: Real-time → Add WebSocket and event streaming
5. **Week 5**: Workers → Build job processor with goroutines
6. **Week 6**: Frontend → React dashboard with DAG builder
7. **Week 7**: DevOps → Docker, K8s, monitoring
8. **Week 8**: Launch → Deploy and start charging!
