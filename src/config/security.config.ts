import { registerAs } from '@nestjs/config';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { plainToClass, Transform } from 'class-transformer';

export class SecurityConfig {
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').map((origin) => origin.trim());
    }
    return value;
  })
  corsOrigins: string[] = ['http://localhost:3000'];

  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  corsEnabled: boolean = true;

  @IsInt()
  @Min(1)
  @Max(3600)
  rateLimitTtl: number = 60;

  @IsInt()
  @Min(1)
  @Max(10000)
  rateLimitLimit: number = 10;
}

export default registerAs('security', () => {
  return plainToClass(SecurityConfig, {
    corsOrigins: process.env.CORS_ORIGINS || 'http://localhost:3000',
    corsEnabled: process.env.CORS_ENABLED || 'true',
    rateLimitTtl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
    rateLimitLimit: parseInt(process.env.RATE_LIMIT_LIMIT || '10', 10),
  });
});
