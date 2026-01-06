# Integration Tests

This directory contains integration tests for the task-management-api service.

## Prerequisites

Before running integration tests, you need:

1. **PostgreSQL Test Database**: A PostgreSQL instance running on port 5433
2. **Node.js**: Version 20.x LTS
3. **Dependencies**: All npm packages installed (`npm install`)

## Setting Up the Test Database

### Option 1: Using Docker Compose (Recommended)

Start the test database using Docker Compose:

```bash
docker compose -f docker-compose.test.yml up -d
```

This will start a PostgreSQL container with:
- Database name: `task_management_api_test`
- Username: `testuser`
- Password: `testpass`
- Port: `5433` (mapped to avoid conflicts with the development database)

### Option 2: Manual PostgreSQL Setup

If Docker is not available, manually create a PostgreSQL database with these settings:

```sql
CREATE DATABASE task_management_api_test;
CREATE USER testuser WITH PASSWORD 'testpass';
GRANT ALL PRIVILEGES ON DATABASE task_management_api_test TO testuser;
```

Ensure PostgreSQL is accessible on `localhost:5433` (or update `.env.test` accordingly).

## Running Migrations

Before running tests for the first time, run database migrations:

```bash
# Load test environment variables
export $(cat .env.test | xargs)

# Run migrations
npm run migration:run
```

## Running the Tests

### Run All Integration Tests

```bash
npm run test:integration
```

This command:
- Runs all tests in `test/integration/` directory
- Uses `jest.config.integration.ts` configuration
- Executes tests serially (via `--runInBand`) to avoid conflicts
- Uses test environment variables from `.env.test`

### Watch Mode

For development, run tests in watch mode:

```bash
npm run test:integration:watch
```

## Test Structure

### Test Suites

- **config.spec.ts**: Configuration validation tests
  - Validates fail-fast behavior with invalid/missing environment variables
  - Ensures application doesn't start with invalid configuration

- **database.spec.ts**: Database connectivity tests
  - Verifies successful connection to test database
  - Validates schema structure after migrations

- **users.spec.ts**: User registration integration tests
  - Tests POST /users endpoint behavior
  - Validates password hashing, duplicate detection, and input validation
  - Ensures behavioral compatibility with source system

### Test Helpers

- **test/helpers/test-app.ts**: Utilities for bootstrapping NestJS test application
- **test/helpers/database.ts**: Database operations (connection, cleanup)
- **test/fixtures/users.ts**: Test data fixtures

## Environment Variables

Integration tests use environment variables from `.env.test`:

```
JWT_SECRET=<your-jwt-secret-at-least-32-characters>
JWT_EXPIRATION_TIME=3600
DB_HOST=localhost
DB_PORT=5433
DB_USERNAME=testuser
DB_PASSWORD=testpass
DB_NAME=task_management_api_test
```

**Note**: The JWT_SECRET must be at least 32 characters long. The actual value is provided in the `.env.test` file.

You can override these by setting environment variables before running tests:

```bash
DB_PORT=5432 npm run test:integration
```

## Continuous Integration

In CI/CD pipelines, the test execution flow should be:

1. Start PostgreSQL test instance (via Docker or CI service)
2. Wait for database to be ready
3. Run migrations: `npm run migration:run`
4. Run integration tests: `npm run test:integration`
5. Stop PostgreSQL test instance

Example GitHub Actions workflow step:

```yaml
- name: Start Test Database
  run: docker compose -f docker-compose.test.yml up -d

- name: Wait for Database
  run: |
    until docker exec task-management-api-test-db pg_isready -U testuser -d task_management_api_test; do
      sleep 1
    done

- name: Run Migrations
  run: |
    export $(cat .env.test | xargs)
    npm run migration:run

- name: Run Integration Tests
  run: npm run test:integration
```

## Troubleshooting

### Tests Fail to Connect to Database

- Verify PostgreSQL is running: `docker ps` or check your local PostgreSQL service
- Check that port 5433 is not in use: `lsof -i :5433` (or `netstat -tuln | grep 5433`)
- Verify connection settings in `.env.test` match your database configuration

### Migration Errors

- Ensure database exists and user has proper permissions
- If migrations have already run, they won't re-run (TypeORM tracks executed migrations)
- To reset: drop and recreate the test database, then run migrations again

### Test Isolation Issues

- Tests clean the database before each test in `users.spec.ts`
- If tests fail intermittently, verify `cleanDatabase()` is working correctly
- Check that tests are running serially (via `--runInBand` flag)

### Port Conflicts

If port 5433 is already in use:

1. Stop the conflicting service
2. Or modify `docker-compose.test.yml` to use a different port
3. Update `.env.test` with the new port
