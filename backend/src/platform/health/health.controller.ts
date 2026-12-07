import {
  Controller,
  Get,
  HttpStatus,
  Inject,
  Logger,
  Req,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import type { Request } from 'express';
import { Redis } from 'ioredis';
import { PrismaService } from '../database/prisma.service.js';
import { ErrorCode } from '../http/error-codes.js';
import { AppException, errorResponseSchema } from '../http/error-response.js';
import { REDIS } from '../redis/redis.module.js';

@ApiTags('platform')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger('Health');

  constructor(
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly prisma: PrismaService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  @Get()
  @ApiServiceUnavailableResponse({
    description: 'A dependency is down',
    standardSchema: errorResponseSchema,
  })
  @HealthCheck()
  async check(@Req() request: Request): Promise<HealthCheckResult> {
    try {
      return await this.health.check([
        () => this.probe('database', () => this.prisma.$queryRaw`SELECT 1`),
        () => this.probe('redis', () => this.redis.ping()),
      ]);
    } catch (error) {
      if (!(error instanceof ServiceUnavailableException)) throw error;
      const failed = Object.entries(
        (error.getResponse() as HealthCheckResult).error ?? {},
      );
      for (const [name, info] of failed) {
        this.logger.warn(
          `[${request.requestId ?? ''}] ${name} down: ${String(info?.['message'] ?? info?.status)}`,
        );
      }
      // Raw driver errors carry internal hosts and addresses
      throw new AppException(
        HttpStatus.SERVICE_UNAVAILABLE,
        ErrorCode.SERVICE_UNAVAILABLE,
        'Health check failed',
        failed.map(([name]) => ({ field: name, message: 'unavailable' })),
      );
    }
  }

  private probe(name: string, run: () => Promise<unknown>) {
    return this.indicators
      .check(name)
      .attempt(() =>
        run().catch((error: unknown) => {
          throw new Error(reason(error));
        }),
      )
      .withTimeout('1s');
  }
}

// Connection failures can arrive as an AggregateError with an empty message
function reason(error: unknown): string {
  if (error instanceof AggregateError && error.errors.length > 0) {
    return error.errors.map(reason).join('; ');
  }
  const text =
    error instanceof Error ? error.message || error.name : String(error);
  return text.replace(/\s+/g, ' ').trim();
}
