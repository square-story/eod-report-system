import { Queue } from 'bullmq';
import { redisConnection } from '@/config/redis';

export type EodJobName = 'INGEST' | 'SUMMARIZE' | 'VALIDATE' | 'FORMAT';

export interface EodJobPayload {
  userId: string;
  teamId: string;
  date: string;
  mongoJobId?: string;
  activityIds?: string[];
  rawLLMOutput?: string;
  zodErrors?: string;
  structuredData?: unknown;
}

const queueOpts = {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
};

export const ingestQueue = new Queue<EodJobPayload, void, EodJobName>('ingest-queue', queueOpts);
export const summarizeQueue = new Queue<EodJobPayload, void, EodJobName>('summarize-queue', queueOpts);
export const validateQueue = new Queue<EodJobPayload, void, EodJobName>('validate-queue', queueOpts);
export const formatQueue = new Queue<EodJobPayload, void, EodJobName>('format-queue', queueOpts);

export async function dispatchIngest(payload: EodJobPayload) {
  return ingestQueue.add('INGEST', payload);
}

export async function dispatchSummarize(payload: EodJobPayload) {
  return summarizeQueue.add('SUMMARIZE', payload);
}

export async function dispatchValidate(payload: EodJobPayload) {
  return validateQueue.add('VALIDATE', payload);
}

export async function dispatchFormat(payload: EodJobPayload) {
  return formatQueue.add('FORMAT', payload);
}
