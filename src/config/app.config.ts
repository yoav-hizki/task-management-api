import { registerAs } from '@nestjs/config';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { plainToClass } from 'class-transformer';

export enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export class AppConfig {
  @IsInt()
  @Min(1)
  @Max(65535)
  port: number = 3000;

  @IsEnum(Environment)
  environment: Environment = Environment.Development;

  @IsString()
  @IsOptional()
  globalPrefix?: string = 'api/v1';
}

export default registerAs('app', () => {
  return plainToClass(AppConfig, {
    port: parseInt(process.env.PORT || '3000', 10),
    environment: process.env.NODE_ENV || Environment.Development,
    globalPrefix: process.env.APP_GLOBAL_PREFIX || 'api/v1',
  });
});
