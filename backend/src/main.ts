import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AppConfig } from './platform/config/app-config.service.js';
import { setupApp } from './platform/setup-app.js';

async function bootstrap() {
  // Read before config validation, which needs a logger to report its errors
  const json = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({ json, flattenParams: json }),
  });
  setupApp(app);
  await app.listen(app.get(AppConfig).port, '0.0.0.0');
}
await bootstrap();
