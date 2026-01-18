// Export configuration classes for type-safe access
export { AppConfig, Environment } from './app.config';
export { DatabaseConfig } from './database.config';
export { AuthConfig } from './auth.config';

// Export configuration namespaces
export { default as appConfig } from './app.config';
export { default as databaseConfig } from './database.config';
export { default as authConfig } from './auth.config';

// Export validation function
export { validateConfig } from './validation';
