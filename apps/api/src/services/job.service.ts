import { jobRepository } from '@/repositories/job.repository';
import type { IJob } from '@/models/Job.model';

export const jobService = {
  async getStatus(jobId: string): Promise<IJob> {
    const job = await jobRepository.findById(jobId);
    if (!job) throw new Error('Job not found');
    return job;
  },
};
