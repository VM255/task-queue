.PHONY: setup infra-up migrate server worker frontend test build docker push

setup:
	@echo "Setting up development environment..."
	@chmod +x scripts/setup.sh
	@./scripts/setup.sh

infra-up:
	@docker-compose -f infra/docker/docker-compose.yml up -d postgres prometheus grafana

infra-down:
	@docker-compose -f infra/docker/docker-compose.yml down

migrate:
	@go run backend/cmd/cli/main.go migrate up

migrate-down:
	@go run backend/cmd/cli/main.go migrate down

server:
	@go run backend/cmd/server/main.go

worker:
	@go run backend/cmd/worker/main.go

frontend:
	@cd frontend && npm run dev

test:
	@go test -v ./backend/...

build:
	@go build -o bin/server backend/cmd/server/main.go
	@go build -o bin/worker backend/cmd/worker/main.go
	@go build -o bin/cli backend/cmd/cli/main.go

docker:
	@docker build -f infra/docker/Dockerfile.backend -t taskflow-backend:latest .
	@docker build -f infra/docker/Dockerfile.frontend -t taskflow-frontend:latest .

lint:
	@golangci-lint run ./backend/...

fmt:
	@gofmt -w ./backend

seed:
	@go run backend/cmd/cli/main.go seed

load-test:
	@chmod +x scripts/load-test.sh
	@./scripts/load-test.sh
