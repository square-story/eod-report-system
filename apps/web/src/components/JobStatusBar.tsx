import { useJobStore } from '@/store/jobStore';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { CheckIcon, XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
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

export function JobStatusBar() {
  const history = useJobStore((s: { history: { type: JobType; status: JobStatus }[] }) => s.history);

  if (history.length === 0) return null;

  return (
    <div className="flex items-center gap-4 py-4">
      {STAGES.map((stage, i) => {
        const status = getStageStatus(stage, history);
        return (
          <div key={stage} className="flex items-center gap-2">
            {i > 0 && <Separator orientation="horizontal" className="w-6 shrink-0" />}
            <div className="flex flex-col items-center gap-2">
              <Badge
                variant={
                  status === 'SUCCEEDED' ? 'default' :
                  status === 'FAILED' ? 'destructive' : 'secondary'
                }
                className={cn(
                  "h-6 w-6 rounded-full p-0 flex items-center justify-center transition-all duration-300",
                  status === 'RUNNING' && "animate-pulse"
                )}
              >
                {status === 'SUCCEEDED' && <CheckIcon className="size-3" />}
                {status === 'FAILED' && <XIcon className="size-3" />}
                {status === 'RUNNING' && <Spinner className="size-3" />}
              </Badge>
              <span className="text-xs text-muted-foreground font-medium">{STAGE_LABELS[stage]}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
