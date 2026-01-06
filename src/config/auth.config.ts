import { registerAs } from '@nestjs/config';

export default registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET!,
  jwtExpirationSeconds: Number(process.env.JWT_EXPIRATION_TIME),
}));
