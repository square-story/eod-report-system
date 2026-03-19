import { Request, Response, NextFunction } from 'express';
import { env } from '@/config/env';
import { errorResponse } from '@/utils/response';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== env.API_SECRET_KEY) {
    res.status(401).json(errorResponse('Unauthorized'));
    return;
  }
  next();
}
