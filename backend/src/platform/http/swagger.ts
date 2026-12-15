import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  type OpenAPIObject,
  SwaggerModule,
} from '@nestjs/swagger';
import { errorResponseSchema } from './error-response.js';

export const DOCS_PATH = 'api/docs';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Music Room API')
    .setDescription('REST API for the Music Room mobile app.')
    .setVersion('1')
    .addBearerAuth()
    .addTag('platform', 'Health and service information')
    .addTag('identity', 'Accounts, sign-in, profiles and friends')
    .addTag('track-vote', 'Live events where guests vote on the next track')
    .addTag('playlist', 'Collaborative playlists edited in real time')
    .addTag('delegation', 'Devices and music control delegation')
    .addGlobalResponse({
      status: 'default',
      description: 'Error',
      standardSchema: errorResponseSchema,
    })
    .build();

  return SwaggerModule.createDocument(app, config, {
    // Readable method names in the Flutter client, e.g. healthCheck
    operationIdFactory: (controller, method) =>
      controller
        .replace(/Controller$/, '')
        .replace(/^./, (c) => c.toLowerCase()) +
      method.replace(/^./, (c) => c.toUpperCase()),
  });
}

export function setupSwagger(app: INestApplication): void {
  SwaggerModule.setup(DOCS_PATH, app, () => createOpenApiDocument(app));
}
