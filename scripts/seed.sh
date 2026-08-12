#!/bin/bash
set -e

echo "Seeding database with sample data..."

go run backend/cmd/cli/main.go seed

echo "✅ Seed complete"
