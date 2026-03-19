import type { ActivityLink } from 'shared';

export interface CreateActivityInput {
  userId: string;
  teamId: string;
  date: string;
  content: string;
  source?: string;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
  links?: ActivityLink[];
}

export interface FindActivitiesQuery {
  date: string;
  userId: string;
  teamId?: string;
}
