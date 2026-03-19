import { Report, IReport } from '@/models/Report.model';
import type { CreateReportInput, UpdateReportInput } from '@/types/report.types';

export const reportRepository = {
  async create(data: CreateReportInput): Promise<IReport> {
    return Report.create(data);
  },

  async findByDateAndUser(date: string, userId: string): Promise<IReport[]> {
    return Report.find({ date, userId }).sort({ createdAt: -1 });
  },

  async findById(id: string): Promise<IReport | null> {
    return Report.findById(id);
  },

  async update(id: string, data: UpdateReportInput): Promise<IReport | null> {
    return Report.findByIdAndUpdate(id, data, { new: true });
  },

  async remove(id: string): Promise<void> {
    await Report.findByIdAndDelete(id);
  }
};
