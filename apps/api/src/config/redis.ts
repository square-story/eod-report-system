import { Redis } from 'ioredis';
import { env } from '@/config/env';

export const redisConnection = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null, // REQUIRED for BullMQ blocking commands
}) as any;
