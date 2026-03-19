import { Worker, Job } from 'bullmq';
import { redisConnection } from '@/config/redis';
import { jobRepository } from '@/repositories/job.repository';
import { activityRepository } from '@/repositories/activity.repository';
import { llmService } from '@/services/llm.service';
import { EODReportSchema } from '@/validators/eod-report.schema';
import { dispatchFormat } from '@/queues/eod.queue';
import { emitJobUpdate } from '@/socket/socket.server';
import { logger } from '@/utils/logger';
import type { EodJobPayload, EodJobName } from '@/queues/eod.queue';
import type { ActivityLink } from 'shared';

async function processValidate(job: Job<EodJobPayload, void, EodJobName>): Promise<void> {
  if (job.name !== 'VALIDATE') return;

  const { userId, mongoJobId } = job.data;
  let rawOutput = job.data.rawLLMOutput;

  if (mongoJobId) {
    await jobRepository.updateStatus(mongoJobId, 'RUNNING');
  }

  emitJobUpdate(userId, { jobId: job.id!, type: 'VALIDATE', status: 'RUNNING' });
  logger.info({ jobId: job.id, attemptsMade: job.attemptsMade }, 'VALIDATE started');

  // On retries: re-call LLM with prior Zod errors as context
  if (job.attemptsMade > 0 && job.data.zodErrors) {
    emitJobUpdate(userId, { jobId: job.id!, type: 'VALIDATE', status: 'RETRYING' });

    const activityIds = job.data.activityIds ?? [];
    const activities = await Promise.all(
      activityIds.map((id) => activityRepository.findById(id)),
    );
    const validActivities = activities.filter(Boolean);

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

    rawOutput = await llmService.summarizeActivities({
      activities: validActivities.map((a) => a!.content),
      links: Array.from(linkMap.values()),
      retryContext: job.data.zodErrors,
    });

    await job.updateData({ ...job.data, rawLLMOutput: rawOutput });
  }

  if (!rawOutput) {
    throw new Error('No rawLLMOutput in job payload');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawOutput);
  } catch {
    await job.updateData({ ...job.data, zodErrors: 'Response was not valid JSON' });
    throw new Error('LLM response was not valid JSON');
  }

  const result = EODReportSchema.safeParse(parsed);

  if (!result.success) {
    const zodErrors = JSON.stringify(result.error.errors, null, 2);
    logger.warn({ jobId: job.id, zodErrors }, 'Zod validation failed');
    await job.updateData({ ...job.data, zodErrors });
    throw new Error(`Zod validation failed: ${zodErrors}`);
  }

  emitJobUpdate(userId, { jobId: job.id!, type: 'VALIDATE', status: 'SUCCEEDED' });

  await dispatchFormat({
    ...job.data,
    structuredData: result.data,
  });

  logger.info({ jobId: job.id }, 'VALIDATE completed, FORMAT dispatched');
}

export function startValidateWorker(): Worker<EodJobPayload, void, EodJobName> {
  const worker = new Worker<EodJobPayload, void, EodJobName>('validate-queue', processValidate, {
    connection: redisConnection,
    concurrency: 5,
  });

  worker.on('failed', async (job, err) => {
    if (!job || job.name !== 'VALIDATE') return;
    logger.error({ jobId: job.id, err }, 'VALIDATE failed');
    const mongoJobId = job.data.mongoJobId;
    if (mongoJobId) {
      await jobRepository.updateStatus(mongoJobId, 'FAILED', err.message);
    }
    emitJobUpdate(job.data.userId, {
      jobId: job.id!,
      type: 'VALIDATE',
      status: 'FAILED',
      message: err.message,
    });
  });

  return worker;
}
