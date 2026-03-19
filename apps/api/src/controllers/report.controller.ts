import { Request, Response, NextFunction } from 'express';
import { reportService } from '@/services/report.service';
import { successResponse } from '@/utils/response';
import { z } from 'zod';

const GenerateSchema = z.object({
  userId: z.string().min(1),
  teamId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const reportController = {
  async generate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, teamId, date } = GenerateSchema.parse(req.body);
      const jobId = await reportService.generate(userId, teamId, date);
      res.status(202).json(successResponse({ jobId }, 'EOD generation started'));
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { date, userId } = req.query as Record<string, string>;
      const reports = await reportService.list(date, userId);
      res.json(successResponse(reports));
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportService.getOne(req.params.id);
      res.json(successResponse(report));
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportService.update(req.params.id, req.body);
      res.json(successResponse(report, 'Report updated'));
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await reportService.remove(id);
      res.json(successResponse({}, 'Report deleted'));
    } catch (error) {
      next(error);
    }
  }
};
