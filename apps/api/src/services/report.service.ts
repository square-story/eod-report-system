import { reportRepository } from '@/repositories/report.repository';
import { jobRepository } from '@/repositories/job.repository';
import { dispatchIngest } from '@/queues/eod.queue';
import type { IReport } from '@/models/Report.model';
import type { UpdateReportInput } from '@/types/report.types';
import { logger } from '@/utils/logger';
import crypto from 'crypto';

export const reportService = {
  async generate(userId: string, teamId: string, date: string): Promise<string> {
    const today = date || new Date().toISOString().split('T')[0];

    // 1. Create MongoDB record first so mongoJobId is available for the payload
    const jobRecord = await jobRepository.create({
      userId,
      teamId,
      date: today,
      bullJobId: crypto.randomUUID(),
      status: 'QUEUED',
    });

    // 2. Dispatch with mongoJobId in payload
    const bullJob = await dispatchIngest({
      userId,
      teamId,
      date: today,
      mongoJobId: jobRecord._id.toString(),
    });

    // 3. Back-fill bullJobId now that we have it
    await jobRepository.updateBullJobId(jobRecord._id.toString(), bullJob.id!);

    logger.info({ jobId: jobRecord._id, bullJobId: bullJob.id }, 'EOD pipeline dispatched');
    return jobRecord._id.toString();
  },

  async list(date: string, userId: string): Promise<IReport[]> {
    return reportRepository.findByDateAndUser(date, userId);
  },

  async getOne(id: string): Promise<IReport> {
    const report = await reportRepository.findById(id);
    if (!report) throw new Error('Report not found');
    return report;
  },

  async update(id: string, data: UpdateReportInput): Promise<IReport> {
    const report = await reportRepository.update(id, data);
    if (!report) throw new Error('Report not found');
    return report;
  },

  async remove(id: string): Promise<void> {
    const report = await reportRepository.findById(id);
    if (!report) throw new Error('Report not found');
    await reportRepository.remove(id);
  }
};
