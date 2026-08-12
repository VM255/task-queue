#!/bin/bash
set -e

echo "🚀 TaskFlow Setup Script"
echo "========================"

# Check prerequisites
echo "Checking prerequisites..."

if ! command -v go &> /dev/null; then
    echo "❌ Go is not installed. Please install Go 1.22+"
    exit 1
fi

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 20+"
    exit 1
fi

if ! command -v docker &> /dev/null; then
    echo "⚠️  Docker is not installed. You'll need it for local Postgres."
fi

GO_VERSION=$(go version | awk '{print $3}' | sed 's/go//')
echo "✅ Go version: $GO_VERSION"

NODE_VERSION=$(node --version)
echo "✅ Node.js version: $NODE_VERSION"

# Setup Go dependencies
echo ""
echo "📦 Installing Go dependencies..."
go mod tidy

# Setup frontend
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Create .env if not exists
if [ ! -f .env ]; then
    echo ""
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env created. Please review and update as needed."
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Start Postgres: make infra-up"
echo "  2. Run migrations: make migrate"
echo "  3. Start server:   make server"
echo "  4. Start worker:   make worker"
echo "  5. Start frontend: make frontend"
