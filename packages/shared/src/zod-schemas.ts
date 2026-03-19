import { z } from 'zod';

export const ActivityLinkSchema = z.object({
  url: z.string().url(),
  label: z.string().optional(),
  type: z.enum(['youtube', 'docs', 'github', 'slack', 'figma', 'other']),
});

export const EODReportSchema = z.object({
  overview: z.string().min(10),
  completedTasks: z.array(z.string()).min(1),
  decisions: z.array(z.string()),
  blockers: z.array(z.string()),
  nextSteps: z.array(z.string()),
  references: z.array(
    z.object({
      url: z.string().url(),
      label: z.string(),
      type: z.enum(['youtube', 'docs', 'github', 'slack', 'figma', 'other']),
    }),
  ),
});

export type EODReport = z.infer<typeof EODReportSchema>;
