#!/bin/bash
set -e

echo "Running database migrations..."

go run backend/cmd/cli/main.go migrate up

echo "✅ Migrations complete"
