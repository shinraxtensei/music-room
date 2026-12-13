import { type INestApplication, VersioningType } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import helmet from 'helmet';
import { AppConfig } from './config/app-config.service.js';
import { AllExceptionsFilter } from './http/all-exceptions.filter.js';
import { requestId } from './http/request-id.middleware.js';
import { requestLogger } from './http/request-logger.middleware.js';
import { setupSwagger } from './http/swagger.js';
import { createValidationPipe } from './http/validation.js';

// Shared by main.ts and the e2e tests so both run the same HTTP stack
export function setupApp(app: INestApplication): void {
  const config = app.get(AppConfig);

  app.use(requestId);
  app.use(requestLogger());
  app.use(
    helmet({
      // Served over plain HTTP; upgrading would break the docs assets when opened by IP
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
    }),
  );
  app.enableCors({ origin: config.corsOrigins });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter(app.get(HttpAdapterHost)));
  app.enableShutdownHooks();
  setupSwagger(app);
}
