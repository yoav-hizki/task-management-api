import { registerAs } from '@nestjs/config';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { plainToClass } from 'class-transformer';

export class AuthConfig {
  @IsString()
  @IsNotEmpty()
  jwtSecret!: string;

  @IsString()
  @IsNotEmpty()
  jwtExpirationTime!: string;

  @IsInt()
  @Min(4)
  @Max(20)
  bcryptSaltRounds: number = 10;
}

export default registerAs('auth', () => {
  return plainToClass(AuthConfig, {
    jwtSecret: process.env.JWT_SECRET,
    jwtExpirationTime: process.env.JWT_EXPIRATION_TIME || '3600s',
    bcryptSaltRounds: parseInt(
      process.env.AUTH_BCRYPT_SALT_ROUNDS || '10',
      10,
    ),
  });
});
