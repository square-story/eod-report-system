import type { JobStatus } from 'shared';

export interface CreateJobInput {
  userId: string;
  teamId: string;
  date: string;
  bullJobId: string;
  status?: JobStatus;
}
