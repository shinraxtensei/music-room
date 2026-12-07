import { type ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { z } from 'zod';
import { AllExceptionsFilter } from './all-exceptions.filter.js';
import type { ErrorResponse } from './error-response.js';
import { createValidationPipe } from './validation.js';

function run(exception: unknown): { body: ErrorResponse; status: number } {
  const reply = vi.fn();
  const adapterHost = {
    httpAdapter: { reply, getRequestUrl: () => '/api/v1/events/42' },
  } as unknown as HttpAdapterHost;
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ requestId: 'req-1' }),
      getResponse: () => ({}),
    }),
  } as unknown as ArgumentsHost;

  new AllExceptionsFilter(adapterHost).catch(exception, host);

  const [, body, status] = reply.mock.calls[0] as [
    unknown,
    ErrorResponse,
    number,
  ];
  return { body, status };
}

describe('AllExceptionsFilter', () => {
  it('maps an HttpException to the standard shape', () => {
    const { body, status } = run(new NotFoundException('Event not found'));

    expect(status).toBe(404);
    expect(body).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Event not found',
      path: '/api/v1/events/42',
      timestamp: expect.any(String),
      requestId: 'req-1',
    });
    expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  });

  it('maps validation issues to VALIDATION_FAILED with field details', async () => {
    const schema = z.object({ name: z.string(), limit: z.number().max(100) });
    const error = await createValidationPipe()
      .transform({ limit: 500 }, {
        type: 'body',
        metatype: undefined,
        schema,
      } as never)
      .then(
        () => undefined,
        (e: unknown) => e,
      );

    const { body, status } = run(error);

    expect(status).toBe(400);
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.details?.map((d) => d.field)).toEqual(['name', 'limit']);
    expect(body.details?.every((d) => d.message.length > 0)).toBe(true);
  });

  it('hides unknown errors behind a generic 500 and logs the real one', () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    const { body, status } = run(new Error('db password is hunter2'));

    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(body.message).toBe('Internal server error');
    expect(JSON.stringify(body)).not.toContain('hunter2');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('hunter2'));
    log.mockRestore();
  });

  describe('Prisma errors', () => {
    const prismaError = (code: string) =>
      new PrismaClientKnownRequestError(
        `Unique constraint failed on the constraint: \`action_logs_pkey\` (${code})`,
        { code, clientVersion: '7.10.1' },
      );

    it.each([
      ['P2002', 409, 'CONFLICT'],
      ['P2025', 404, 'NOT_FOUND'],
      ['P2003', 400, 'BAD_REQUEST'],
    ])(
      'maps %s to %i %s without the Prisma message',
      (code, statusCode, errorCode) => {
        const warn = vi
          .spyOn(Logger.prototype, 'warn')
          .mockImplementation(() => undefined);

        const { body, status } = run(prismaError(code));

        expect(status).toBe(statusCode);
        expect(body.code).toBe(errorCode);
        expect(JSON.stringify(body)).not.toMatch(/action_logs|constraint|P20/);
        warn.mockRestore();
      },
    );
  });
});
