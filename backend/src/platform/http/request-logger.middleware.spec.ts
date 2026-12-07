import { EventEmitter } from 'node:events';
import type { Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  levelFor,
  requestLogger,
  shouldSkip,
} from './request-logger.middleware.js';

function run(req: Partial<Request>, statusCode: number) {
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const res = Object.assign(new EventEmitter(), {
    statusCode,
  }) as unknown as Response;
  const next = vi.fn();
  const request = {
    method: 'GET',
    baseUrl: '',
    headers: {},
    ip: '10.0.0.7',
    ...req,
  } as Request;

  requestLogger(logger as unknown as Logger)(request, res, next);
  (res as unknown as EventEmitter).emit('finish');

  expect(next).toHaveBeenCalledOnce();
  return logger;
}

describe('levelFor', () => {
  it.each([
    [200, 'log'],
    [304, 'log'],
    [400, 'warn'],
    [404, 'warn'],
    [499, 'warn'],
    [500, 'error'],
    [503, 'error'],
  ])('%i is %s', (status, level) => {
    expect(levelFor(status)).toBe(level);
  });
});

describe('shouldSkip', () => {
  it.each(['/api/v1/health', '/api/docs', '/api/docs/swagger-ui.css'])(
    'skips %s',
    (path) => {
      expect(shouldSkip(path)).toBe(true);
    },
  );

  it.each(['/api/docs-json', '/api/v1/healthy', '/api/v1/events'])(
    'logs %s',
    (path) => {
      expect(shouldSkip(path)).toBe(false);
    },
  );
});

describe('requestLogger', () => {
  it('logs one line with the matched route and no query string', () => {
    const logger = run(
      {
        originalUrl: '/api/v1/events/42?token=secret',
        route: { path: '/api/v1/events/:eventId' },
        requestId: 'req-1',
        headers: { 'x-platform': 'ios', authorization: 'Bearer secret' },
      },
      200,
    );

    expect(logger.log).toHaveBeenCalledOnce();
    const [message, fields] = logger.log.mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    expect(message).toBe('GET /api/v1/events/:eventId 200');
    expect(fields).toMatchObject({
      requestId: 'req-1',
      route: '/api/v1/events/:eventId',
      statusCode: 200,
      userId: null,
      platform: 'ios',
      deviceModel: 'unknown',
      ip: '10.0.0.7',
    });
    expect(JSON.stringify(fields)).not.toMatch(/secret|token|authorization/i);
  });

  it('uses the path without its query string when no route matched', () => {
    const logger = run({ originalUrl: '/api/v1/nope?x=1' }, 404);

    expect(logger.warn).toHaveBeenCalledWith(
      'GET /api/v1/nope 404',
      expect.objectContaining({ route: '/api/v1/nope' }),
    );
    expect(logger.log).not.toHaveBeenCalled();
  });

  it('uses the path when only the not-found wildcard matched', () => {
    const logger = run(
      { originalUrl: '/api/v1/nope', route: { path: '/api*path' } },
      404,
    );

    expect(logger.warn).toHaveBeenCalledWith(
      'GET /api/v1/nope 404',
      expect.objectContaining({ route: '/api/v1/nope' }),
    );
  });

  it('logs the user id once auth has set one', () => {
    const logger = run(
      { originalUrl: '/api/v1/me', user: { id: 'u-1' } } as Partial<Request>,
      500,
    );

    expect(logger.error).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ userId: 'u-1' }),
    );
  });

  it('does not log skipped paths', () => {
    const logger = run({ originalUrl: '/api/v1/health' }, 200);

    expect(logger.log).not.toHaveBeenCalled();
  });
});
