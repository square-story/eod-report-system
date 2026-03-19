import { describe, it, expect } from 'vitest';
import { EODReportSchema } from '../eod-report.schema';

const validReport = {
  overview: 'Completed the BullMQ pipeline integration and fixed retry logic.',
  completedTasks: ['Implemented VALIDATE worker', 'Fixed exponential backoff config'],
  decisions: ['Use BullMQ over RabbitMQ for simplicity'],
  blockers: [],
  nextSteps: ['Add integration tests', 'Deploy to staging'],
  references: [
    { url: 'https://github.com/taskforcesh/bullmq', label: 'BullMQ repo', type: 'github' as const },
  ],
};

describe('EODReportSchema', () => {
  it('accepts a valid report shape', () => {
    const result = EODReportSchema.safeParse(validReport);
    expect(result.success).toBe(true);
  });

  it('rejects a report with missing overview', () => {
    const { overview: _overview, ...noOverview } = validReport;
    const result = EODReportSchema.safeParse(noOverview);
    expect(result.success).toBe(false);
  });

  it('rejects a report with overview shorter than 10 chars', () => {
    const result = EODReportSchema.safeParse({ ...validReport, overview: 'Too short' });
    expect(result.success).toBe(false);
  });

  it('rejects an empty completedTasks array', () => {
    const result = EODReportSchema.safeParse({ ...validReport, completedTasks: [] });
    expect(result.success).toBe(false);
  });

  it('strips extra unknown fields (Zod default behavior)', () => {
    const result = EODReportSchema.safeParse({ ...validReport, unexpectedField: 'should be stripped' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect('unexpectedField' in result.data).toBe(false);
    }
  });

  it('rejects a reference with an invalid URL', () => {
    const result = EODReportSchema.safeParse({
      ...validReport,
      references: [{ url: 'not-a-url', label: 'test', type: 'other' }],
    });
    expect(result.success).toBe(false);
  });
});
