import { activityRepository } from '@/repositories/activity.repository';
import type { IActivity } from '@/models/Activity.model';
import type { CreateActivityInput, FindActivitiesQuery } from '@/types/activity.types';

export const activityService = {
  async create(data: CreateActivityInput): Promise<IActivity> {
    return activityRepository.create(data);
  },

  async findByDateAndUser(query: FindActivitiesQuery): Promise<IActivity[]> {
    return activityRepository.findByDateAndUser(query.date, query.userId, query.teamId);
  },

  async deleteById(id: string): Promise<void> {
    const activity = await activityRepository.findById(id);
    if (!activity) throw new Error('Activity not found');
    await activityRepository.deleteById(id);
  },
};
