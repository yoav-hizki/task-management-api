import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';

describe('Configuration Validation (Integration)', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeAll(() => {
    // Save original environment
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    // Restore original environment after each test
    process.env = { ...originalEnv };
  });

  it('should fail to start when JWT_SECRET is missing', async () => {
    // Remove JWT_SECRET
    delete process.env.JWT_SECRET;

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when JWT_SECRET is too short (less than 32 characters)', async () => {
    process.env.JWT_SECRET = 'tooshort';

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when JWT_EXPIRATION_TIME is missing', async () => {
    delete process.env.JWT_EXPIRATION_TIME;

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when JWT_EXPIRATION_TIME is not a number', async () => {
    process.env.JWT_EXPIRATION_TIME = 'notanumber';

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when DB_HOST is missing', async () => {
    delete process.env.DB_HOST;

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when DB_PORT is invalid (not a number)', async () => {
    process.env.DB_PORT = 'notaport';

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when DB_USERNAME is missing', async () => {
    delete process.env.DB_USERNAME;

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when DB_PASSWORD is missing', async () => {
    delete process.env.DB_PASSWORD;

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should fail to start when DB_NAME is missing', async () => {
    delete process.env.DB_NAME;

    await expect(
      Test.createTestingModule({
        imports: [AppModule],
      }).compile(),
    ).rejects.toThrow(/Config validation error/);
  });

  it('should successfully start with all required environment variables', async () => {
    // Ensure all required env vars are set with valid values
    process.env.JWT_SECRET =
      'testsecretthatisatleastthirtytwocharacterslong123456';
    process.env.JWT_EXPIRATION_TIME = '3600';
    process.env.DB_HOST = 'localhost';
    process.env.DB_PORT = '5433';
    process.env.DB_USERNAME = 'testuser';
    process.env.DB_PASSWORD = 'testpass';
    process.env.DB_NAME = 'task_management_api_test';

    let moduleFixture: TestingModule | undefined;

    try {
      moduleFixture = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      expect(moduleFixture).toBeDefined();
    } finally {
      if (moduleFixture) {
        await moduleFixture.close();
      }
    }
  });
});
