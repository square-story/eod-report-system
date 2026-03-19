import { Schema, model, Document } from 'mongoose';
import type { ActivityLink } from 'shared';

export interface IActivity extends Document {
  userId: string;
  teamId: string;
  date: string; // ISO date string YYYY-MM-DD
  content: string;
  source: string;
  tags: string[];
  priority: 'low' | 'medium' | 'high';
  links: ActivityLink[];
  createdAt: Date;
  updatedAt: Date;
}

const ActivityLinkSubSchema = new Schema(
  {
    url: { type: String, required: true },
    label: { type: String },
    type: {
      type: String,
      enum: ['youtube', 'docs', 'github', 'slack', 'figma', 'other'],
      default: 'other',
    },
  },
  { _id: false },
);

const ActivitySchema = new Schema<IActivity>(
  {
    userId: { type: String, required: true },
    teamId: { type: String, required: true },
    date: { type: String, required: true },
    content: { type: String, required: true },
    source: { type: String, default: 'manual' },
    tags: [{ type: String }],
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    links: [ActivityLinkSubSchema],
  },
  { timestamps: true },
);

ActivitySchema.index({ userId: 1, teamId: 1, date: 1 });

export const Activity = model<IActivity>('Activity', ActivitySchema);
