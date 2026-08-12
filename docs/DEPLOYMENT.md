# Deployment Guide

## Local Development

### Prerequisites
- Go 1.22+
- Node.js 20+
- Docker & Docker Compose
- Make

### Quick Start
```bash
# 1. Clone and setup
git clone <repo>
cd taskflow
cp .env.example .env
make setup

# 2. Start infrastructure
docker-compose -f infra/docker/docker-compose.yml up -d postgres

# 3. Run migrations
make migrate

# 4. Start services (in separate terminals)
make server    # Terminal 1
make worker    # Terminal 2
make frontend  # Terminal 3
```

### Access Points
- Frontend: http://localhost:3000
- API: http://localhost:8080
- gRPC: localhost:50051
- Prometheus: http://localhost:9091
- Grafana: http://localhost:3001 (admin/admin)

## Docker Deployment

### Build Images
```bash
make docker
```

### Run Full Stack
```bash
docker-compose -f infra/docker/docker-compose.yml up -d
```

### Scale Workers
```bash
docker-compose -f infra/docker/docker-compose.yml up -d --scale worker=5
```

## Kubernetes Deployment

### Prerequisites
- kubectl configured
- EKS/GKE/AKS cluster or minikube
- Helm 3

### Deploy
```bash
# Create namespace
kubectl create namespace taskflow

# Apply manifests
kubectl apply -f infra/k8s/ -n taskflow

# Check status
kubectl get pods -n taskflow
kubectl get svc -n taskflow
```

### Configure Ingress
```bash
# Update ingress with your domain
kubectl edit ingress taskflow-ingress -n taskflow

# Get load balancer IP
kubectl get ingress taskflow-ingress -n taskflow
```

### Auto-scaling
```bash
# HPA automatically scales based on CPU/memory
kubectl get hpa -n taskflow

# Manual scale
kubectl scale deployment taskflow-server --replicas=10 -n taskflow
kubectl scale deployment taskflow-worker --replicas=5 -n taskflow
```

## AWS Deployment (Terraform)

### Setup
```bash
cd infra/terraform
terraform init
```

### Deploy
```bash
terraform plan -var="db_password=your-secure-password"
terraform apply
```

### Outputs
```bash
terraform output
# cluster_endpoint = "..."
# db_endpoint = "..."
```

### Configure kubectl
```bash
aws eks update-kubeconfig --region us-east-1 --name taskflow-cluster
```

## Monitoring

### Prometheus
- Scrapes metrics from all services
- Default retention: 15 days
- Query examples:
  ```promql
  rate(taskflow_http_requests_total[5m])
  taskflow_jobs_processed_total / taskflow_jobs_failed_total
  ```

### Grafana Dashboards
Import dashboards from `infra/grafana/dashboards/`:
- TaskFlow Overview
- Job Processing Metrics
- Worker Pool Status
- API Performance

### Alerts
Configure alert rules for:
- High failure rate (> 5%)
- Worker pool exhaustion
- Database connection pool saturation
- API latency p99 > 500ms

## Backup and Recovery

### Database Backup
```bash
# Automated daily backups with pg_dump
pg_dump -h $DB_HOST -U taskflow taskflow > backup_$(date +%Y%m%d).sql

# Point-in-time recovery with WAL archiving
```

### Disaster Recovery
1. Restore database from latest backup
2. Redeploy application containers
3. Workers automatically resume processing
4. No lost jobs (all state in database)
