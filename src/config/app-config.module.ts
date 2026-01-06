import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DATABASE_CONFIG, DatabaseConfig, AUTH_CONFIG, AuthConfig } from './tokens';
import databaseConfig from './database.config';
import authConfig from './auth.config';

@Global()
@Module({
  imports: [ConfigModule.forFeature(databaseConfig), ConfigModule.forFeature(authConfig)],
  providers: [
    {
      provide: DATABASE_CONFIG,
      useFactory: (configService: ConfigService): DatabaseConfig =>
        configService.get<DatabaseConfig>('database')!,
      inject: [ConfigService],
    },
    {
      provide: AUTH_CONFIG,
      useFactory: (configService: ConfigService): AuthConfig =>
        configService.get<AuthConfig>('auth')!,
      inject: [ConfigService],
    },
  ],
  exports: [DATABASE_CONFIG, AUTH_CONFIG],
})
export class AppConfigModule {}
