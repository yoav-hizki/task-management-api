import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { createTestApp, closeTestApp } from '../helpers/test-app';
import {
  createTestDataSource,
  cleanDatabase,
  closeTestDataSource,
} from '../helpers/database';
import {
  validUser,
  anotherValidUser,
  userWithShortPassword,
  userWithoutUsername,
  userWithoutPassword,
  userWithEmptyUsername,
  userWithEmptyPassword,
} from '../fixtures/users';
import { compare as bcryptCompare } from 'bcrypt';
import { UserEntity } from '../../src/db/entities/user.entity';

describe('User Registration (Integration)', () => {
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

    // Initialize data source for database operations
    dataSource = await createTestDataSource();

    // Create the app once for all tests
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await closeTestDataSource(dataSource);
  });

  beforeEach(async () => {
    // Clean database before each test to ensure isolation
    await cleanDatabase(dataSource);
  });

  describe('POST /users', () => {
    it('should successfully register a new user and return 201 with id and username', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(validUser)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('username', validUser.username);
      expect(response.body).not.toHaveProperty('password');
      expect(response.body).not.toHaveProperty('passwordHash');

      // Verify the id is a valid UUID
      expect(response.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
    });

    it('should hash the password in the database (not store plaintext)', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(validUser)
        .expect(201);

      const userId = response.body.id;

      // Query the database to check the stored password
      const userRepository = dataSource.getRepository(UserEntity);
      const storedUser = await userRepository.findOne({
        where: { id: userId },
      });

      expect(storedUser).toBeDefined();
      expect(storedUser!.passwordHash).toBeDefined();
      // Password should not be stored as plaintext
      expect(storedUser!.passwordHash).not.toBe(validUser.password);

      // Verify that the hashed password can be verified with bcrypt
      const passwordMatches = await bcryptCompare(
        validUser.password,
        storedUser!.passwordHash,
      );
      expect(passwordMatches).toBe(true);
    });

    it('should return 409 Conflict when registering a duplicate username', async () => {
      // Register the user first time
      await request(app.getHttpServer())
        .post('/users')
        .send(validUser)
        .expect(201);

      // Try to register the same username again
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(validUser)
        .expect(409);

      expect(response.body).toHaveProperty('statusCode', 409);
      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain(validUser.username);
      expect(response.body.message).toContain('already registered');
    });

    it('should allow registration of different users', async () => {
      // Register first user
      const firstResponse = await request(app.getHttpServer())
        .post('/users')
        .send(validUser)
        .expect(201);

      // Register second user with different username
      const secondResponse = await request(app.getHttpServer())
        .post('/users')
        .send(anotherValidUser)
        .expect(201);

      expect(firstResponse.body.id).not.toBe(secondResponse.body.id);
      expect(firstResponse.body.username).toBe(validUser.username);
      expect(secondResponse.body.username).toBe(anotherValidUser.username);
    });

    it('should return 400 Bad Request when username is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userWithoutUsername)
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.some((msg: string) => msg.includes('username'))).toBe(true);
    });

    it('should return 400 Bad Request when password is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userWithoutPassword)
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.some((msg: string) => msg.includes('password'))).toBe(true);
    });

    it('should return 400 Bad Request when username is empty', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userWithEmptyUsername)
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.some((msg: string) => msg.includes('username'))).toBe(true);
    });

    it('should return 400 Bad Request when password is empty', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userWithEmptyPassword)
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.some((msg: string) => msg.includes('password'))).toBe(true);
    });

    it('should return 400 Bad Request when password is too short (less than 6 characters)', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userWithShortPassword)
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(
        response.body.message.some((msg: string) =>
          msg.includes('password') && msg.includes('6')
        ),
      ).toBe(true);
    });

    it('should return 400 Bad Request for invalid request body type', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send('invalid data')
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
    });

    it('should return 400 Bad Request for non-string username', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send({ username: 12345, password: 'password123' })
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.some((msg: string) => msg.includes('username'))).toBe(true);
    });

    it('should return 400 Bad Request for non-string password', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send({ username: 'testuser', password: 12345 })
        .expect(400);

      expect(response.body).toHaveProperty('statusCode', 400);
      expect(response.body).toHaveProperty('message');
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.some((msg: string) => msg.includes('password'))).toBe(true);
    });
  });
});
