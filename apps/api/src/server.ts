import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import type { BaseAdapter } from '@bull-board/api/dist/src/queueAdapters/base';

import { env } from '@/config/env';
import { connectDB } from '@/config/db';
import { logger } from '@/utils/logger';
import { initSocket } from '@/socket/socket.server';
import { ingestQueue, summarizeQueue, validateQueue, formatQueue } from '@/queues/eod.queue';
import { startCronJobs } from '@/utils/cron';

import { startIngestWorker } from '@/workers/ingest.worker';
import { startSummarizeWorker } from '@/workers/summarize.worker';
import { startValidateWorker } from '@/workers/validate.worker';
import { startFormatWorker } from '@/workers/format.worker';

import activityRoutes from '@/routes/activity.routes';
import reportRoutes from '@/routes/report.routes';
import jobRoutes from '@/routes/job.routes';
import { errorMiddleware } from '@/middlewares/error.middleware';

const app = express();

app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
}));
app.use(express.json());

// Bull Board
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  // BullMQ v5 <-> bull-board type mismatch; cast to satisfy the API
  queues: [
    new BullMQAdapter(ingestQueue) as unknown as BaseAdapter,
    new BullMQAdapter(summarizeQueue) as unknown as BaseAdapter,
    new BullMQAdapter(validateQueue) as unknown as BaseAdapter,
    new BullMQAdapter(formatQueue) as unknown as BaseAdapter,
  ],
  serverAdapter,
});

if (env.NODE_ENV === 'production') {
  // Basic auth for Bull Board in production
  app.use('/admin/queues', (req, res, next) => {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Basic ')) {
      res.set('WWW-Authenticate', 'Basic realm="Bull Board"');
      res.status(401).send('Unauthorized');
      return;
    }
    next();
  });
}

app.use('/admin/queues', serverAdapter.getRouter());

// Routes
app.use('/api/activities', activityRoutes);
app.use('/api/eod', reportRoutes);
app.use('/api/jobs', jobRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Error middleware (must be last)
app.use(errorMiddleware);

async function start(): Promise<void> {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  // Start workers
  startIngestWorker();
  startSummarizeWorker();
  startValidateWorker();
  startFormatWorker();

  // Start cron
  startCronJobs();

  httpServer.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'API server started');
  });
}

start().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
