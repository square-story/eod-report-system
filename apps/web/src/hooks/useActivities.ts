import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface Activity {
  _id: string;
  userId: string;
  teamId: string;
  date: string;
  content: string;
  source?: string;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
  links?: { url: string; label?: string; type: string }[];
  createdAt: string;
}

interface CreateActivityInput {
  userId: string;
  teamId: string;
  date: string;
  content: string;
  source?: string;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
  links?: { url: string; label?: string; type: string }[];
}

export function useActivities(date: string, userId: string, teamId?: string) {
  const params = new URLSearchParams({ date, userId, ...(teamId ? { teamId } : {}) });
  return useQuery({
    queryKey: ['activities', date, userId],
    queryFn: () => api.get<Activity[]>(`/api/activities?${params}`),
    enabled: !!date && !!userId,
  });
}

export function useCreateActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateActivityInput) => api.post<Activity>('/api/activities', data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activities', variables.date, variables.userId] });
    },
  });
}

export function useDeleteActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; date: string; userId: string }) =>
      api.delete(`/api/activities/${id}`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activities', variables.date, variables.userId] });
    },
  });
}
