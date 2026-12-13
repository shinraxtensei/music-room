import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AppConfig } from './platform/config/app-config.service.js';
import { setupApp } from './platform/setup-app.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  await app.listen(app.get(AppConfig).port, '0.0.0.0');
}
await bootstrap();
