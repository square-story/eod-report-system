import { motion } from 'framer-motion';
import { useJobStore } from '@/store/jobStore';
import type { JobType, JobStatus } from 'shared';

const STAGES: JobType[] = ['INGEST', 'SUMMARIZE', 'VALIDATE', 'FORMAT'];

const STAGE_LABELS: Record<JobType, string> = {
  INGEST: 'Ingest',
  SUMMARIZE: 'Summarize',
  VALIDATE: 'Validate',
  FORMAT: 'Format',
};

function getStageStatus(stageType: JobType, history: { type: JobType; status: JobStatus }[]): JobStatus | 'PENDING' {
  const entries = history.filter((h) => h.type === stageType);
  if (entries.length === 0) return 'PENDING';
  return entries[entries.length - 1].status;
}

const STATUS_COLORS: Record<JobStatus | 'PENDING', string> = {
  PENDING: 'bg-gray-200',
  QUEUED: 'bg-gray-300',
  RUNNING: 'bg-blue-400',
  RETRYING: 'bg-yellow-400',
  SUCCEEDED: 'bg-green-500',
  FAILED: 'bg-red-500',
};

export function JobStatusBar() {
  const history = useJobStore((s: { history: { type: JobType; status: JobStatus }[] }) => s.history);

  if (history.length === 0) return null;

  return (
    <div className="flex items-center gap-4 py-4">
      {STAGES.map((stage, i) => {
        const status = getStageStatus(stage, history);
        return (
          <div key={stage} className="flex items-center gap-2">
            {i > 0 && <div className="w-6 h-px bg-gray-200" />}
            <div className="flex flex-col items-center gap-1">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: status === 'SUCCEEDED' ? 'spring' : 'tween',
                  duration: 0.4,
                  bounce: status === 'SUCCEEDED' ? 0.3 : 0,
                }}
                className={`w-4 h-4 rounded-full ${STATUS_COLORS[status]} relative`}
              >
                {status === 'RUNNING' && (
                  <span className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-75" />
                )}
                {status === 'SUCCEEDED' && (
                  <motion.span
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', duration: 0.4, bounce: 0.3 }}
                    className="absolute inset-0 flex items-center justify-center text-white text-[8px]"
                  >
                    ✓
                  </motion.span>
                )}
                {status === 'FAILED' && (
                  <motion.div
                    animate={{ x: [0, -4, 4, -4, 0] }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0"
                  />
                )}
              </motion.div>
              <span className="text-xs text-gray-500">{STAGE_LABELS[stage]}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
