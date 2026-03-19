import { Worker, Job } from 'bullmq';
import { redisConnection } from '@/config/redis';
import { jobRepository } from '@/repositories/job.repository';
import { reportRepository } from '@/repositories/report.repository';
import { toMarkdown } from '@/utils/formatter';
import { EODReportSchema } from '@/validators/eod-report.schema';
import { emitJobUpdate } from '@/socket/socket.server';
import { logger } from '@/utils/logger';
import type { EodJobPayload, EodJobName } from '@/queues/eod.queue';
import type { Types } from 'mongoose';

async function processFormat(job: Job<EodJobPayload, void, EodJobName>): Promise<void> {
  if (job.name !== 'FORMAT') return;

  const { userId, teamId, date, mongoJobId, structuredData } = job.data;

  emitJobUpdate(userId, { jobId: job.id!, type: 'FORMAT', status: 'RUNNING' });
  logger.info({ jobId: job.id, userId }, 'FORMAT started');

  const parsed = EODReportSchema.safeParse(structuredData);
  if (!parsed.success) {
    throw new Error(`Invalid structured data in FORMAT: ${JSON.stringify(parsed.error.errors)}`);
  }

  const markdown = toMarkdown(parsed.data);

  await reportRepository.create({
    userId,
    teamId,
    date,
    structured: parsed.data,
    markdown,
    status: 'DRAFT',
    jobId: mongoJobId as unknown as Types.ObjectId,
  });

  if (mongoJobId) {
    await jobRepository.updateStatus(mongoJobId, 'SUCCEEDED');
  }

  emitJobUpdate(userId, { jobId: job.id!, type: 'FORMAT', status: 'SUCCEEDED' });
  logger.info({ jobId: job.id }, 'FORMAT completed — report saved');
}

export function startFormatWorker(): Worker<EodJobPayload, void, EodJobName> {
  const worker = new Worker<EodJobPayload, void, EodJobName>('format-queue', processFormat, {
    connection: redisConnection,
    concurrency: 5,
  });

  worker.on('failed', async (job, err) => {
    if (!job || job.name !== 'FORMAT') return;
    logger.error({ jobId: job.id, err }, 'FORMAT failed');
    const mongoJobId = job.data.mongoJobId;
    if (mongoJobId) {
      await jobRepository.updateStatus(mongoJobId, 'FAILED', err.message);
    }
    emitJobUpdate(job.data.userId, {
      jobId: job.id!,
      type: 'FORMAT',
      status: 'FAILED',
      message: err.message,
    });
  });

  return worker;
}
