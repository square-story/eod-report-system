import { useState } from 'react';
import { useJobStore } from '@/store/jobStore';
import { useJobSocket } from '@/hooks/useJobSocket';
import { useGenerateReport, useReports } from '@/hooks/useReport';
import type { Report } from '@/hooks/useReport';
import { ActivityInput } from '@/components/ActivityInput';
import { ActivityList } from '@/components/ActivityList';
import { GenerateButton } from '@/components/GenerateButton';
import { JobStatusBar } from '@/components/JobStatusBar';
import { ReportViewer } from '@/components/ReportViewer';
import type { JobUpdate } from 'shared';

// Simplified: userId/teamId are hardcoded for this internal tool (no auth system)
const USER_ID = 'user1';
const TEAM_ID = 'team1';

export function Dashboard() {
  const today = new Date().toISOString().split('T')[0];
  const [phase, setPhase] = useState<'idle' | 'generating' | 'done'>('idle');

  useJobSocket(USER_ID);

  const currentJob = useJobStore((s: { currentJob: JobUpdate | null }) => s.currentJob);
  const { mutate: generateReport } = useGenerateReport();
  const { data: reports, refetch: refetchReports } = useReports(today, USER_ID);

  function handleGenerate() {
    setPhase('generating');
    generateReport(
      { userId: USER_ID, teamId: TEAM_ID, date: today },
      {
        onError: () => setPhase('idle'),
      },
    );
  }

  // Detect pipeline completion
  const isFormatSucceeded = currentJob?.type === 'FORMAT' && currentJob?.status === 'SUCCEEDED';
  if (isFormatSucceeded && phase === 'generating') {
    setPhase('done');
    refetchReports();
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">EOD Report</h1>
        <p className="text-sm text-gray-500 mt-1">{today}</p>
      </div>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Log Activities
        </h2>
        <ActivityInput userId={USER_ID} teamId={TEAM_ID} date={today} />
        <ActivityList userId={USER_ID} teamId={TEAM_ID} date={today} />
      </section>

      <section className="space-y-3">
        <GenerateButton phase={phase} onClick={handleGenerate} />
        <JobStatusBar />
      </section>

      {reports && reports.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Today's Reports
          </h2>
          {(reports as Report[]).map((report) => (
            <ReportViewer key={report._id} report={report} />
          ))}
        </section>
      )}
    </div>
  );
}
