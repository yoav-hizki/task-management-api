import { registerAs } from '@nestjs/config';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { plainToClass } from 'class-transformer';

export class DatabaseConfig {
  @IsString()
  @IsNotEmpty()
  host!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  port!: number;

  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;

  @IsString()
  @IsNotEmpty()
  database!: string;

  @IsBoolean()
  @IsOptional()
  ssl: boolean = false;

  @IsBoolean()
  @IsOptional()
  logging: boolean = false;
}

export default registerAs('database', () => {
  return plainToClass(DatabaseConfig, {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL_ENABLED === 'true',
    logging: process.env.DB_LOGGING_ENABLED === 'true',
  });
});
