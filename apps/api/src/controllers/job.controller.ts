import { Request, Response, NextFunction } from 'express';
import { jobService } from '@/services/job.service';
import { successResponse } from '@/utils/response';

export const jobController = {
  async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const job = await jobService.getStatus(req.params.jobId);
      res.json(successResponse(job));
    } catch (err) {
      next(err);
    }
  },
};
