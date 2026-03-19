import { Request, Response, NextFunction } from 'express';
import { activityService } from '@/services/activity.service';
import { CreateActivitySchema } from '@/validators/activity.validator';
import { successResponse } from '@/utils/response';

export const activityController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = CreateActivitySchema.parse(req.body);
      const activity = await activityService.create(body);
      res.status(201).json(successResponse(activity, 'Activity created'));
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { date, userId, teamId } = req.query as Record<string, string>;
      const activities = await activityService.findByDateAndUser({ date, userId, teamId });
      res.json(successResponse(activities));
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await activityService.deleteById(req.params.id);
      res.json(successResponse(null, 'Activity deleted'));
    } catch (err) {
      next(err);
    }
  },
};
