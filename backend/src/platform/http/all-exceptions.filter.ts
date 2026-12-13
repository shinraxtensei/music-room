import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import type { Request } from 'express';
import { ErrorCode, errorCodeForStatus } from './error-codes.js';
import { AppException, type ErrorResponse } from './error-response.js';

type Described = Pick<
  ErrorResponse,
  'statusCode' | 'code' | 'message' | 'details'
>;

const prismaErrors: Partial<Record<string, Described>> = {
  P2002: {
    statusCode: HttpStatus.CONFLICT,
    code: ErrorCode.CONFLICT,
    message: 'Resource already exists',
  },
  P2025: {
    statusCode: HttpStatus.NOT_FOUND,
    code: ErrorCode.NOT_FOUND,
    message: 'Resource not found',
  },
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const requestId = request.requestId ?? '';

    const body: ErrorResponse = {
      ...this.describe(exception, requestId),
      path: httpAdapter.getRequestUrl(request) as string,
      timestamp: new Date().toISOString(),
      requestId,
    };
    httpAdapter.reply(ctx.getResponse(), body, body.statusCode);
  }

  private describe(exception: unknown, requestId: string): Described {
    if (exception instanceof AppException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        ...(exception.details && { details: exception.details }),
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return {
        statusCode: status,
        code: errorCodeForStatus(status),
        message: messageOf(exception),
      };
    }

    // Prisma messages name tables and constraints, so they stay in the logs
    if (exception instanceof PrismaClientKnownRequestError) {
      const known = prismaErrors[exception.code];
      if (known) return known;
      this.logger.warn(
        `[${requestId}] ${exception.code}: ${exception.message}`,
      );
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
        message: 'Invalid request',
      };
    }

    this.logger.error(
      `[${requestId}] ${exception instanceof Error ? exception.stack : String(exception)}`,
    );
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
    };
  }
}

function messageOf(exception: HttpException): string {
  const response = exception.getResponse();
  if (
    typeof response === 'object' &&
    response !== null &&
    'message' in response
  ) {
    const { message } = response;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join('; ');
  }
  return exception.message;
}
