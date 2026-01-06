import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DATABASE_CONFIG, DatabaseConfig } from '../config/tokens';
import { AppConfigModule } from '../config';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      useFactory: async (databaseConfig: DatabaseConfig) => ({
        type: 'postgres',
        host: databaseConfig.host,
        port: databaseConfig.port,
        username: databaseConfig.username,
        password: databaseConfig.password,
        database: databaseConfig.database,
        entities: ['dist/db/entities/**/*.js'],
        migrations: ['dist/db/migrations/*.js'],
        synchronize: false,
      }),
      inject: [DATABASE_CONFIG],
    }),
  ],
})
export class DbModule {}
