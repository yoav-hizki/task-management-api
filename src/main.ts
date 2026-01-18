import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('app.port', 3000);
  const globalPrefix = configService.get<string>('app.globalPrefix', 'api/v1');

  app.setGlobalPrefix(globalPrefix);

  await app.listen(port);
}
bootstrap();
