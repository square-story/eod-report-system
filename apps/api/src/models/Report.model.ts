import { Schema, model, Document, Types } from 'mongoose';
import type { EODReport } from 'shared';
import type { ReportStatus } from 'shared';

export interface IReport extends Document {
  userId: string;
  teamId: string;
  date: string;
  structured: EODReport;
  markdown: string;
  status: ReportStatus;
  jobId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ReportSchema = new Schema<IReport>(
  {
    userId: { type: String, required: true },
    teamId: { type: String, required: true },
    date: { type: String, required: true },
    structured: { type: Schema.Types.Mixed, required: true },
    markdown: { type: String, required: true },
    status: { type: String, enum: ['DRAFT', 'FINAL'], default: 'DRAFT' },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
  },
  { timestamps: true },
);

ReportSchema.index({ userId: 1, date: 1 });

export const Report = model<IReport>('Report', ReportSchema);
