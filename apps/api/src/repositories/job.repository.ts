import { Job, IJob } from '@/models/Job.model';
import type { CreateJobInput } from '@/types/job.types';
import type { JobStatus } from 'shared';

export const jobRepository = {
  async create(data: CreateJobInput): Promise<IJob> {
    return Job.create(data);
  },

  async updateStatus(mongoJobId: string, status: JobStatus, errorMessage?: string): Promise<void> {
    const update: Partial<IJob> & { errorMessage?: string } = { status };
    if (errorMessage !== undefined) update.errorMessage = errorMessage;
    await Job.updateOne({ _id: mongoJobId }, update);
  },

  async updateBullJobId(mongoJobId: string, bullJobId: string): Promise<void> {
    await Job.updateOne({ _id: mongoJobId }, { bullJobId });
  },

  async findByBullJobId(bullJobId: string): Promise<IJob | null> {
    return Job.findOne({ bullJobId });
  },

  async findById(id: string): Promise<IJob | null> {
    return Job.findById(id);
  },
};
