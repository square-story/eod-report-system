import { create } from 'zustand';
import type { JobUpdate } from 'shared';

interface JobStore {
  currentJob: JobUpdate | null;
  history: JobUpdate[];
  setJobStatus: (update: JobUpdate) => void;
  resetJob: () => void;
}

// Re-export for convenience
export type { JobUpdate };

export const useJobStore = create<JobStore>((set) => ({
  currentJob: null,
  history: [],
  setJobStatus: (update) =>
    set((state) => ({
      currentJob: update,
      history: [...state.history, update],
    })),
  resetJob: () => set({ currentJob: null, history: [] }),
}));
