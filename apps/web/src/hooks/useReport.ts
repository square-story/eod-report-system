import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { EODReport } from 'shared';

export interface Report {
  _id: string;
  userId: string;
  teamId: string;
  date: string;
  structured: EODReport;
  markdown: string;
  status: 'DRAFT' | 'FINAL';
  createdAt: string;
}

export function useReports(date: string, userId: string) {
  const params = new URLSearchParams({ date, userId });
  return useQuery({
    queryKey: ['reports', date, userId],
    queryFn: () => api.get<Report[]>(`/api/eod?${params}`),
    enabled: !!date && !!userId,
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: ['report', id],
    queryFn: () => api.get<Report>(`/api/eod/${id}`),
    enabled: !!id,
  });
}

export function useUpdateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Report> }) =>
      api.patch<Report>(`/api/eod/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['report', variables.id] });
    },
  });
}

export function useGenerateReport() {
  return useMutation({
    mutationFn: (data: { userId: string; teamId: string; date: string }) =>
      api.post<{ jobId: string }>('/api/eod/generate', data),
  });
}
