import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useJobStore } from '@/store/jobStore';
import type { JobUpdate } from 'shared';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export function useJobSocket(userId: string) {
  const setJobStatus = useJobStore((s) => s.setJobStatus);

  useEffect(() => {
    if (!userId) return;

    const socket = io(BASE_URL);

    socket.emit('join', userId);

    socket.on('job:update', (update: JobUpdate) => {
      setJobStatus(update as JobUpdate);
    });

    return () => {
      socket.off('job:update');
      socket.disconnect();
    };
  }, [userId, setJobStatus]);
}
