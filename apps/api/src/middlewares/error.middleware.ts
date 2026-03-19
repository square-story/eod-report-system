import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { errorResponse } from '@/utils/response';
import { logger } from '@/utils/logger';

export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  logger.error({ err }, 'Unhandled error');

  if (err instanceof ZodError) {
    res.status(400).json(errorResponse(err.errors.map((e) => e.message).join(', ')));
    return;
  }

  const status = (err as Error & { status?: number }).status ?? 500;
  res.status(status).json(errorResponse(err.message || 'Internal server error'));
}
