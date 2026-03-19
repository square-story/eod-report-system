import { Worker, Job } from 'bullmq';
import { redisConnection } from '@/config/redis';
import { activityRepository } from '@/repositories/activity.repository';
import { jobRepository } from '@/repositories/job.repository';
import { dispatchSummarize } from '@/queues/eod.queue';
import { emitJobUpdate } from '@/socket/socket.server';
import { logger } from '@/utils/logger';
import type { EodJobPayload, EodJobName } from '@/queues/eod.queue';

async function processIngest(job: Job<EodJobPayload, void, EodJobName>): Promise<void> {
  if (job.name !== 'INGEST') return;

  const { userId, teamId, date, mongoJobId } = job.data;

  if (mongoJobId) {
    await jobRepository.updateStatus(job.data.mongoJobId!, 'RUNNING');
  }

  emitJobUpdate(userId, { jobId: job.id!, type: 'INGEST', status: 'RUNNING' });
  logger.info({ jobId: job.id, userId, date }, 'INGEST started');

  const activities = await activityRepository.findByDateAndUser(date, userId, teamId);

  if (activities.length === 0) {
    throw new Error('No activities found for the given date');
  }

  if (mongoJobId) {
    await jobRepository.updateStatus(mongoJobId, 'SUCCEEDED');
  }

  emitJobUpdate(userId, { jobId: job.id!, type: 'INGEST', status: 'SUCCEEDED' });

  await dispatchSummarize({
    ...job.data,
    activityIds: activities.map((a) => a._id.toString()),
  });

  logger.info({ jobId: job.id, count: activities.length }, 'INGEST completed, SUMMARIZE dispatched');
}

export function startIngestWorker(): Worker<EodJobPayload, void, EodJobName> {
  const worker = new Worker<EodJobPayload, void, EodJobName>('ingest-queue', processIngest, {
    connection: redisConnection,
    concurrency: 5,
  });

  worker.on('failed', async (job, err) => {
    if (!job || job.name !== 'INGEST') return;
    logger.error({ jobId: job.id, err }, 'INGEST failed');
    const mongoJobId = job.data.mongoJobId;
    if (mongoJobId) {
      await jobRepository.updateStatus(mongoJobId, 'FAILED', err.message);
    }
    emitJobUpdate(job.data.userId, {
      jobId: job.id!,
      type: 'INGEST',
      status: 'FAILED',
      message: err.message,
    });
  });

  return worker;
}
