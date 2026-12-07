import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/platform/setup-app.js';

describe('platform (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health reports the database and Redis up', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.details.database.status).toBe('up');
    expect(res.body.details.redis.status).toBe('up');
  });

  it('an unknown route returns the standard error shape', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/nope')
      .set('X-Request-Id', 'e2e-test-1')
      .expect(404);

    expect(res.headers['x-request-id']).toBe('e2e-test-1');
    expect(res.body).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: expect.any(String),
      path: '/api/v1/nope',
      timestamp: expect.any(String),
      requestId: 'e2e-test-1',
    });
  });

  it('creates a request id when the client sends none', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/nope')
      .expect(404);

    expect(res.body.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.headers['x-request-id']).toBe(res.body.requestId);
  });

  it('serves the OpenAPI document with the health path', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200)
      .expect('Content-Type', /json/);

    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.paths).toHaveProperty('/api/v1/health');
    expect(res.body.components.schemas).toHaveProperty('ErrorResponse');
  });
});
