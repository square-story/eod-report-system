import type { EODReport, ReportStatus } from 'shared';
import type { Types } from 'mongoose';

export interface CreateReportInput {
  userId: string;
  teamId: string;
  date: string;
  structured: EODReport;
  markdown: string;
  status: ReportStatus;
  jobId: Types.ObjectId;
}

export interface UpdateReportInput {
  structured?: EODReport;
  markdown?: string;
  status?: ReportStatus;
}
