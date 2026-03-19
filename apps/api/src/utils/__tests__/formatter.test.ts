import { describe, it, expect } from 'vitest';
import { toMarkdown } from '../formatter';
import type { EODReport } from 'shared';

const validReport: EODReport = {
  overview: 'Completed the BullMQ pipeline integration and fixed retry logic.',
  completedTasks: ['Implemented VALIDATE worker', 'Fixed exponential backoff config'],
  decisions: ['Use BullMQ over RabbitMQ for simplicity'],
  blockers: ['Redis connection timeout in CI'],
  nextSteps: ['Add integration tests', 'Deploy to staging'],
  references: [
    { url: 'https://github.com/taskforcesh/bullmq', label: 'BullMQ repo', type: 'github' },
    { url: 'https://www.youtube.com/watch?v=abc', label: 'BullMQ tutorial', type: 'youtube' },
  ],
};

describe('toMarkdown', () => {
  it('includes all section headers', () => {
    const md = toMarkdown(validReport);
    expect(md).toContain('## Overview');
    expect(md).toContain('## ✅ Completed Tasks');
    expect(md).toContain('## 🤔 Decisions');
    expect(md).toContain('## 🚧 Blockers');
    expect(md).toContain('## 🔜 Next Steps');
    expect(md).toContain('## 🔗 References');
  });

  it('renders completed tasks as list items', () => {
    const md = toMarkdown(validReport);
    expect(md).toContain('- Implemented VALIDATE worker');
    expect(md).toContain('- Fixed exponential backoff config');
  });

  it('includes the overview text', () => {
    const md = toMarkdown(validReport);
    expect(md).toContain(validReport.overview);
  });

  it('omits Decisions section when empty', () => {
    const md = toMarkdown({ ...validReport, decisions: [] });
    expect(md).not.toContain('## 🤔 Decisions');
  });

  it('omits Blockers section when empty', () => {
    const md = toMarkdown({ ...validReport, blockers: [] });
    expect(md).not.toContain('## 🚧 Blockers');
  });

  it('omits References section when empty', () => {
    const md = toMarkdown({ ...validReport, references: [] });
    expect(md).not.toContain('## 🔗 References');
  });

  it('renders references grouped by type with clickable links', () => {
    const md = toMarkdown(validReport);
    expect(md).toContain('[BullMQ repo](https://github.com/taskforcesh/bullmq)');
    expect(md).toContain('[BullMQ tutorial](https://www.youtube.com/watch?v=abc)');
    expect(md).toContain('### GitHub');
    expect(md).toContain('### YouTube');
  });
});
