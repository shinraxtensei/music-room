import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { clientInfoFrom } from './client-info.js';

const SKIPPED = /^\/api\/(v1\/health|docs)(\/|$)/;

export function shouldSkip(path: string): boolean {
  return SKIPPED.test(path);
}

export function levelFor(statusCode: number): 'log' | 'warn' | 'error' {
  if (statusCode >= 500) return 'error';
  if (statusCode >= 400) return 'warn';
  return 'log';
}

export function requestLogger(logger = new Logger('Request')) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const started = process.hrtime.bigint();

    // On finish the route is matched and auth has run
    res.on('finish', () => {
      const path = req.originalUrl.split('?')[0] ?? '/';
      if (shouldSkip(path)) return;

      const pattern = req.route
        ? `${req.baseUrl}${String(req.route.path)}`
        : '';
      // Unknown routes land on Nest's wildcard not-found route, e.g. /api*path
      const route = pattern && !pattern.includes('*') ? pattern : path;
      const durationMs =
        Math.round(Number(process.hrtime.bigint() - started) / 1e5) / 10;
      const user = (req as Request & { user?: { id?: string } }).user;

      logger[levelFor(res.statusCode)](
        `${req.method} ${route} ${res.statusCode}`,
        {
          requestId: req.requestId ?? null,
          method: req.method,
          route,
          statusCode: res.statusCode,
          durationMs,
          userId: user?.id ?? null,
          ...clientInfoFrom(req.headers),
          ip: req.ip ?? null,
        },
      );
    });

    next();
  };
}
