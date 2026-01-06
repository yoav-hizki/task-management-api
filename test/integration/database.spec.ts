import { INestApplication } from '@nestjs/common';
import { createTestApp, closeTestApp } from '../helpers/test-app';
import {
  createTestDataSource,
  closeTestDataSource,
} from '../helpers/database';
import { DataSource } from 'typeorm';

describe('Database Connectivity (Integration)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    // Set up test environment variables
    process.env.JWT_SECRET =
      'testsecretthatisatleastthirtytwocharacterslong123456';
    process.env.JWT_EXPIRATION_TIME = '3600';
    process.env.DB_HOST = 'localhost';
    process.env.DB_PORT = '5433';
    process.env.DB_USERNAME = 'testuser';
    process.env.DB_PASSWORD = 'testpass';
    process.env.DB_NAME = 'task_management_api_test';
  });

  afterEach(async () => {
    if (app) {
      await closeTestApp(app);
    }
    if (dataSource) {
      await closeTestDataSource(dataSource);
    }
  });

  it('should successfully connect to test database', async () => {
    dataSource = await createTestDataSource();

    expect(dataSource).toBeDefined();
    expect(dataSource.isInitialized).toBe(true);
  });

  it('should successfully initialize application with database connection', async () => {
    app = await createTestApp();

    expect(app).toBeDefined();
  });

  it('should have correct database schema after migrations', async () => {
    dataSource = await createTestDataSource();

    // Query to check if user table exists
    const userTableExists = await dataSource.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'user'
      );
    `);

    expect(userTableExists[0].exists).toBe(true);

    // Query to check if task table exists
    const taskTableExists = await dataSource.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'task'
      );
    `);

    expect(taskTableExists[0].exists).toBe(true);

    // Verify user table has expected columns
    const userColumns = await dataSource.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'user'
      ORDER BY ordinal_position;
    `);

    const userColumnNames = userColumns.map((col: any) => col.column_name);
    expect(userColumnNames).toContain('id');
    expect(userColumnNames).toContain('username');
    expect(userColumnNames).toContain('password_hash');
  });
});
