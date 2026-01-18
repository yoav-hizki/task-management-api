import { plainToClass } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AppConfig, Environment } from './app.config';
import { DatabaseConfig } from './database.config';
import { AuthConfig } from './auth.config';

export function validateConfig(config: Record<string, any>) {
  const errors = [];

  // Transform raw env vars to AppConfig and validate
  const appConfig = plainToClass(AppConfig, {
    port: parseInt(config.PORT || '3000', 10),
    environment: config.NODE_ENV || Environment.Development,
    globalPrefix: config.APP_GLOBAL_PREFIX || 'api/v1',
  });
  const appErrors = validateSync(appConfig, {
    skipMissingProperties: false,
  });
  errors.push(...appErrors);

  // Transform raw env vars to DatabaseConfig and validate
  const databaseConfig = plainToClass(DatabaseConfig, {
    host: config.DB_HOST,
    port: parseInt(config.DB_PORT || '5432', 10),
    username: config.DB_USERNAME,
    password: config.DB_PASSWORD,
    database: config.DB_NAME,
    ssl: config.DB_SSL_ENABLED === 'true',
    logging: config.DB_LOGGING_ENABLED === 'true',
  });
  const databaseErrors = validateSync(databaseConfig, {
    skipMissingProperties: false,
  });
  errors.push(...databaseErrors);

  // Transform raw env vars to AuthConfig and validate
  const authConfig = plainToClass(AuthConfig, {
    jwtSecret: config.JWT_SECRET,
    jwtExpirationTime: config.JWT_EXPIRATION_TIME || '3600s',
    bcryptSaltRounds: parseInt(config.AUTH_BCRYPT_SALT_ROUNDS || '10', 10),
  });
  const authErrors = validateSync(authConfig, {
    skipMissingProperties: false,
  });
  errors.push(...authErrors);

  if (errors.length > 0) {
    const errorMessages = errors.map((error) => {
      const constraints = error.constraints
        ? Object.values(error.constraints).join(', ')
        : 'Unknown validation error';
      return `${error.property}: ${constraints}`;
    });

    throw new Error(
      `Configuration validation failed:\n${errorMessages.join('\n')}`,
    );
  }

  return config;
}
