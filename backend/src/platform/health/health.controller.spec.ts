import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type {
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import type { Request } from 'express';
import type { Redis } from 'ioredis';
import type { PrismaService } from '../database/prisma.service.js';
import { AppException } from '../http/error-response.js';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('reports which check is down without the driver message', async () => {
    const leak = 'connect ECONNREFUSED 172.20.0.4:5432';
    const health = {
      check: vi.fn().mockRejectedValue(
        new ServiceUnavailableException({
          status: 'error',
          info: { redis: { status: 'up' } },
          error: { database: { status: 'down', message: leak } },
          details: {},
        }),
      ),
    } as unknown as HealthCheckService;
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const controller = new HealthController(
      health,
      {} as HealthIndicatorService,
      {} as PrismaService,
      {} as Redis,
    );

    const error = await controller
      .check({ requestId: 'req-9' } as Request)
      .then(
        () => undefined,
        (e: unknown) => e,
      );

    expect(error).toBeInstanceOf(AppException);
    const exception = error as AppException;
    expect(exception.getStatus()).toBe(503);
    expect(exception.details).toEqual([
      { field: 'database', message: 'unavailable' },
    ]);
    expect(JSON.stringify(exception.details)).not.toContain('172.20');
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/req-9.*database.*172\.20\.0\.4/),
    );
    warn.mockRestore();
  });
});
