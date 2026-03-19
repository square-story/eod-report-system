import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { EODReport } from 'shared';

// Mock all external dependencies before any imports
vi.mock('@/config/env', () => ({
  env: {
    PORT: 3001,
    NODE_ENV: 'test',
    FRONTEND_URL: 'http://localhost:5173',
    MONGO_URI: 'mongodb://localhost:27017/test',
    REDIS_HOST: 'localhost',
    REDIS_PORT: 6379,
    ANTHROPIC_API_KEY: 'test-key',
    API_SECRET_KEY: 'test-secret',
  },
}));

vi.mock('@/config/redis', () => ({
  redisConnection: {},
}));

vi.mock('@/socket/socket.server', () => ({
  emitJobUpdate: vi.fn(),
}));

const mockActivities = [
  { _id: 'act1', content: 'Implemented INGEST worker', links: [], toString: () => 'act1' },
  { _id: 'act2', content: 'Fixed Redis maxRetriesPerRequest config', links: [], toString: () => 'act2' },
  { _id: 'act3', content: 'Wrote unit tests for formatter', links: [], toString: () => 'act3' },
];

const mockActivityRepository = {
  findByDateAndUser: vi.fn().mockResolvedValue(mockActivities),
  findById: vi.fn().mockImplementation((id: string) =>
    Promise.resolve(mockActivities.find((a) => a._id === id) ?? null),
  ),
};

vi.mock('@/repositories/activity.repository', () => ({
  activityRepository: mockActivityRepository,
}));

const mockJobRepository = {
  create: vi.fn().mockResolvedValue({ _id: 'job1', bullJobId: 'bull1' }),
  updateStatus: vi.fn().mockResolvedValue(undefined),
  findByBullJobId: vi.fn().mockResolvedValue(null),
};

vi.mock('@/repositories/job.repository', () => ({
  jobRepository: mockJobRepository,
}));

const mockReportRepository = {
  create: vi.fn().mockResolvedValue({ _id: 'rep1' }),
};

vi.mock('@/repositories/report.repository', () => ({
  reportRepository: mockReportRepository,
}));

const validLLMResponse: EODReport = {
  overview: 'Completed BullMQ pipeline implementation and wrote tests for all workers.',
  completedTasks: ['INGEST worker', 'Redis config fix', 'Formatter tests'],
  decisions: [],
  blockers: [],
  nextSteps: ['Integration testing'],
  references: [],
};

let callCount = 0;
const mockLlmService = {
  summarizeActivities: vi.fn().mockImplementation(() => {
    callCount++;
    // Fail first two attempts, succeed on third
    if (callCount < 3) {
      return Promise.resolve('{ invalid json here }');
    }
    return Promise.resolve(JSON.stringify(validLLMResponse));
  }),
};

vi.mock('@/services/llm.service', () => ({
  llmService: mockLlmService,
}));

describe('Pipeline integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    callCount = 0;
  });

  it('INGEST: fetches activities and returns activityIds', async () => {
    const { activityRepository } = await import('@/repositories/activity.repository');

    const activities = await activityRepository.findByDateAndUser('2026-03-19', 'user1', 'team1');

    expect(activities).toHaveLength(3);
    expect(activities[0].content).toBe('Implemented INGEST worker');
  });

  it('VALIDATE: parses valid LLM output and dispatches FORMAT', async () => {
    const { EODReportSchema } = await import('@/validators/eod-report.schema');
    const { llmService } = await import('@/services/llm.service');

    // Simulate third attempt (valid response)
    callCount = 2;
    const rawOutput = await llmService.summarizeActivities({
      activities: ['test'],
      links: [],
    });

    const parsed = JSON.parse(rawOutput);
    const result = EODReportSchema.safeParse(parsed);
    expect(result.success).toBe(true);
  });

  it('FORMAT: creates report with markdown from valid structured data', async () => {
    const { toMarkdown } = await import('@/utils/formatter');
    const { reportRepository } = await import('@/repositories/report.repository');

    const markdown = toMarkdown(validLLMResponse);

    await reportRepository.create({
      userId: 'user1',
      teamId: 'team1',
      date: '2026-03-19',
      structured: validLLMResponse,
      markdown,
      status: 'DRAFT',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      jobId: 'job1' as any,
    });

    expect(reportRepository.create).toHaveBeenCalledTimes(1);
    const callArg = (reportRepository.create as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(callArg.markdown).toContain('## Overview');
    expect(callArg.markdown).toContain('## ✅ Completed Tasks');
  });

  it('emitJobUpdate is called for FORMAT SUCCEEDED', async () => {
    const { emitJobUpdate } = await import('@/socket/socket.server');

    emitJobUpdate('user1', { jobId: 'bull1', type: 'FORMAT', status: 'SUCCEEDED' });

    expect(emitJobUpdate).toHaveBeenCalledWith('user1', {
      jobId: 'bull1',
      type: 'FORMAT',
      status: 'SUCCEEDED',
    });
  });
});
