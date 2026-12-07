import { type INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/platform/setup-app.js';

const client = {
  'X-Platform': 'android',
  'X-Device-Model': 'Pixel 8',
  'X-App-Version': '0.1.0',
};

describe('request logging (e2e)', () => {
  let app: INestApplication<App>;
  const lines: {
    level: string;
    message: string;
    fields: Record<string, unknown>;
  }[] = [];

  beforeAll(async () => {
    for (const level of ['log', 'warn', 'error'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation(function (
        this: Logger,
        message: unknown,
        ...rest: unknown[]
      ) {
        if ((this as unknown as { context?: string }).context === 'Request') {
          lines.push({
            level,
            message: String(message),
            fields: rest[0] as Record<string, unknown>,
          });
        }
      });
    }
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.init();
  });

  beforeEach(() => {
    lines.length = 0;
  });

  afterAll(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  it('logs one line for a matched route', async () => {
    await request(app.getHttpServer())
      .get('/api/docs-json?x=1')
      .set(client)
      .expect(200);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 'log',
      message: 'GET /api/docs-json 200',
      fields: {
        route: '/api/docs-json',
        statusCode: 200,
        userId: null,
        platform: 'android',
        deviceModel: 'Pixel 8',
        appVersion: '0.1.0',
      },
    });
  });

  it('logs one line for an unknown route, with the request id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/nope')
      .set({ ...client, 'X-Platform': 'windows' })
      .expect(404);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 'warn',
      fields: {
        requestId: res.headers['x-request-id'],
        route: '/api/v1/nope',
        statusCode: 404,
        platform: 'invalid',
        deviceModel: 'Pixel 8',
      },
    });
  });

  it('does not log the health check', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(lines).toHaveLength(0);
  });
});
