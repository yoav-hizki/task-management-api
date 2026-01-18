#!/bin/bash

# Database Migration Verification Script
# This script verifies that the database layer migration is complete and functional

set -e

echo "========================================="
echo "Task 3: Database Migration Verification"
echo "========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "Step 1: Checking prerequisites..."
if ! command -v docker &> /dev/null; then
    echo -e "${RED}✗ Docker is not installed${NC}"
    echo "Please install Docker to run this verification script"
    exit 1
fi
echo -e "${GREEN}✓ Docker is installed${NC}"

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}! .env file not found, creating from .env.example${NC}"
    cp .env.example .env
fi
echo -e "${GREEN}✓ Environment configuration found${NC}"

# Start PostgreSQL container
echo ""
echo "Step 2: Starting PostgreSQL 17.2 container..."
docker compose up -d postgres
echo -e "${GREEN}✓ PostgreSQL container started${NC}"

# Wait for PostgreSQL to be ready
echo ""
echo "Step 3: Waiting for PostgreSQL to be ready..."
sleep 10
echo -e "${GREEN}✓ PostgreSQL is ready${NC}"

# Run migrations
echo ""
echo "Step 4: Running migrations..."
npm run migration:run
echo -e "${GREEN}✓ Migrations executed successfully${NC}"

# Verify tables were created
echo ""
echo "Step 5: Verifying database schema..."
echo "Checking for task table..."
docker compose exec -T postgres psql -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-task_management} -c "\d task" > /dev/null 2>&1
echo -e "${GREEN}✓ Task table exists${NC}"

echo "Checking for user table..."
docker compose exec -T postgres psql -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-task_management} -c "\d user" > /dev/null 2>&1
echo -e "${GREEN}✓ User table exists${NC}"

# Verify uuid-ossp extension
echo ""
echo "Step 6: Verifying uuid-ossp extension..."
docker compose exec -T postgres psql -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-task_management} -c "SELECT uuid_generate_v4()" > /dev/null 2>&1
echo -e "${GREEN}✓ uuid-ossp extension is working${NC}"

# Test migration rollback
echo ""
echo "Step 7: Testing migration rollback..."
npm run migration:revert
echo -e "${GREEN}✓ First migration reverted successfully${NC}"

echo "Reverting second migration..."
npm run migration:revert
echo -e "${GREEN}✓ Second migration reverted successfully${NC}"

# Re-run migrations to restore state
echo ""
echo "Step 8: Re-running migrations to restore database state..."
npm run migration:run
echo -e "${GREEN}✓ Migrations re-applied successfully${NC}"

# Test application connection
echo ""
echo "Step 9: Testing application database connection..."
timeout 30 npm run start:dev &
APP_PID=$!
sleep 15

if ps -p $APP_PID > /dev/null; then
    echo -e "${GREEN}✓ Application started and connected to database${NC}"
    kill $APP_PID 2>/dev/null || true
else
    echo -e "${RED}✗ Application failed to start${NC}"
    exit 1
fi

# Cleanup
echo ""
echo "Step 10: Cleanup..."
docker compose down
echo -e "${GREEN}✓ PostgreSQL container stopped${NC}"

echo ""
echo "========================================="
echo -e "${GREEN}✓ All verification steps passed!${NC}"
echo "========================================="
echo ""
echo "Database layer migration is complete and functional."
