import { Worker, Job } from 'bullmq';
import { redisConnection } from '@/config/redis';
import { activityRepository } from '@/repositories/activity.repository';
import { jobRepository } from '@/repositories/job.repository';
import { llmService } from '@/services/llm.service';
import { dispatchValidate } from '@/queues/eod.queue';
import { emitJobUpdate } from '@/socket/socket.server';
import { logger } from '@/utils/logger';
import type { EodJobPayload, EodJobName } from '@/queues/eod.queue';
import type { ActivityLink } from 'shared';

async function processSummarize(job: Job<EodJobPayload, void, EodJobName>): Promise<void> {
  if (job.name !== 'SUMMARIZE') return;

  const { userId, mongoJobId, activityIds } = job.data;

  if (mongoJobId) {
    await jobRepository.updateStatus(mongoJobId, 'RUNNING');
  }

  emitJobUpdate(userId, { jobId: job.id!, type: 'SUMMARIZE', status: 'RUNNING' });
  logger.info({ jobId: job.id, userId }, 'SUMMARIZE started');

  if (!activityIds || activityIds.length === 0) {
    throw new Error('No activityIds in job payload');
  }

  const activities = await Promise.all(
    activityIds.map((id) => activityRepository.findById(id)),
  );

  const validActivities = activities.filter(Boolean);

  // Collect all unique links across activities (deduplicate by url)
  const linkMap = new Map<string, ActivityLink>();
  for (const activity of validActivities) {
    if (activity && activity.links) {
      for (const link of activity.links) {
        if (!linkMap.has(link.url)) {
          linkMap.set(link.url, link as ActivityLink);
        }
      }
    }
  }

  const deduplicatedLinks = Array.from(linkMap.values());

  const rawLLMOutput = await llmService.summarizeActivities({
    activities: validActivities.map((a) => a!.content),
    links: deduplicatedLinks,
    retryContext: job.data.zodErrors,
  });

  emitJobUpdate(userId, { jobId: job.id!, type: 'SUMMARIZE', status: 'SUCCEEDED' });

  await dispatchValidate({
    ...job.data,
    rawLLMOutput,
  });

  logger.info({ jobId: job.id }, 'SUMMARIZE completed, VALIDATE dispatched');
}

export function startSummarizeWorker(): Worker<EodJobPayload, void, EodJobName> {
  const worker = new Worker<EodJobPayload, void, EodJobName>('summarize-queue', processSummarize, {
    connection: redisConnection,
    concurrency: 5,
  });

  worker.on('failed', async (job, err) => {
    if (!job || job.name !== 'SUMMARIZE') return;
    logger.error({ jobId: job.id, err }, 'SUMMARIZE failed');
    const mongoJobId = job.data.mongoJobId;
    if (mongoJobId) {
      await jobRepository.updateStatus(mongoJobId, 'FAILED', err.message);
    }
    emitJobUpdate(job.data.userId, {
      jobId: job.id!,
      type: 'SUMMARIZE',
      status: 'FAILED',
      message: err.message,
    });
  });

  return worker;
}
