import { HttpException } from '@nestjs/common';
import { z } from 'zod';
import { ErrorCode } from './error-codes.js';

export const errorDetailSchema = z.object({
  field: z.string().optional(),
  message: z.string(),
});

export const errorResponseSchema = z
  .object({
    statusCode: z.number().int().min(400).max(599),
    code: z.enum(Object.values(ErrorCode)),
    message: z.string(),
    details: z.array(errorDetailSchema).optional(),
    path: z.string(),
    timestamp: z.iso.datetime(),
    requestId: z.string(),
  })
  .meta({ id: 'ErrorResponse' });

export type ErrorDetail = z.infer<typeof errorDetailSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export class AppException extends HttpException {
  constructor(
    status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: ErrorDetail[],
  ) {
    super(message, status);
  }
}
