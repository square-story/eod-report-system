import { z } from 'zod';
import { ActivityLinkSchema } from 'shared';

export const CreateActivitySchema = z.object({
  userId: z.string().min(1),
  teamId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  content: z.string().min(1),
  source: z.string().optional(),
  tags: z.array(z.string()).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  links: z.array(ActivityLinkSchema).optional(),
});

export type CreateActivityBody = z.infer<typeof CreateActivitySchema>;
