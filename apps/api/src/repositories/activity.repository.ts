import { Activity, IActivity } from '@/models/Activity.model';
import type { CreateActivityInput } from '@/types/activity.types';

export const activityRepository = {
  async create(data: CreateActivityInput): Promise<IActivity> {
    return Activity.create(data);
  },

  async findByDateAndUser(date: string, userId: string, teamId?: string): Promise<IActivity[]> {
    const query: Record<string, string> = { date, userId };
    if (teamId) query.teamId = teamId;
    return Activity.find(query).sort({ createdAt: 1 });
  },

  async findById(id: string): Promise<IActivity | null> {
    return Activity.findById(id);
  },

  async deleteById(id: string): Promise<void> {
    await Activity.findByIdAndDelete(id);
  },

  async getActiveUsersByDate(date: string): Promise<{ userId: string; teamId: string }[]> {
    return Activity.aggregate([
      { $match: { date } },
      { $group: { _id: { userId: '$userId', teamId: '$teamId' } } },
      { $project: { _id: 0, userId: '$_id.userId', teamId: '$_id.teamId' } },
    ]);
  },
};
