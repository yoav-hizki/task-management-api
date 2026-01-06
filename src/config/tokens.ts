export const DATABASE_CONFIG = Symbol('DATABASE_CONFIG');
export const AUTH_CONFIG = Symbol('AUTH_CONFIG');

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

export interface AuthConfig {
  jwtSecret: string;
  jwtExpirationSeconds: number;
}
