import { useState } from 'react';
import { useReports } from '@/hooks/useReport';
import type { Report } from '@/hooks/useReport';
import { ReportViewer } from '@/components/ReportViewer';

const USER_ID = 'user1';

export function ReportHistory() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const { data: reports, isLoading } = useReports(selectedDate, USER_ID);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Report History</h1>
      </div>

      <div>
        <label className="text-sm text-gray-600 mr-2">Date:</label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="border border-gray-200 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {isLoading && <p className="text-sm text-gray-500">Loading reports…</p>}

      {!isLoading && (!reports || reports.length === 0) && (
        <p className="text-sm text-gray-400">No reports found for {selectedDate}.</p>
      )}

      <div className="space-y-4">
        {reports?.map((report: Report) => (
          <ReportViewer key={report._id} report={report} />
        ))}
      </div>
    </div>
  );
}
