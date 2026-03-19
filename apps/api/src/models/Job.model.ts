import { Schema, model, Document } from 'mongoose';
import type { JobStatus } from 'shared';

export interface IJob extends Document {
  userId: string;
  teamId: string;
  date: string;
  bullJobId: string;
  status: JobStatus;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
  {
    userId: { type: String, required: true },
    teamId: { type: String, required: true },
    date: { type: String, required: true },
    bullJobId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'RETRYING'],
      default: 'QUEUED',
    },
    errorMessage: { type: String },
  },
  { timestamps: true },
);

JobSchema.index({ userId: 1, date: 1 });

export const Job = model<IJob>('Job', JobSchema);
