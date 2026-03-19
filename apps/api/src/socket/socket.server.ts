import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import type { JobUpdate } from 'shared';

let io: SocketIOServer | null = null;

export function initSocket(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    logger.info({ socketId: socket.id }, 'Socket connected');

    socket.on('join', (userId: string) => {
      socket.join(`user:${userId}`);
      logger.info({ socketId: socket.id, userId }, 'Socket joined room');
    });

    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id }, 'Socket disconnected');
    });
  });

  return io;
}

export function emitJobUpdate(userId: string, update: JobUpdate): void {
  if (!io) {
    logger.warn('Socket.io not initialized — skipping emit');
    return;
  }
  io.to(`user:${userId}`).emit('job:update', update);
}
