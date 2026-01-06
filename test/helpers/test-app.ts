import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';

export interface TestAppOptions {
  envOverrides?: Record<string, string>;
}

export async function createTestApp(
  options: TestAppOptions = {},
): Promise<INestApplication> {
  // Apply environment variable overrides
  if (options.envOverrides) {
    Object.entries(options.envOverrides).forEach(([key, value]) => {
      process.env[key] = value;
    });
  }

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();

  // Configure the same global pipes as the main app
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  await app.init();

  return app;
}

export async function closeTestApp(app: INestApplication): Promise<void> {
  if (app) {
    await app.close();
  }
}
