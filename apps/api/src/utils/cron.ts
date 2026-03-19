import cron from 'node-cron';
import { activityRepository } from '@/repositories/activity.repository';
import { dispatchIngest } from '@/queues/eod.queue';
import { logger } from '@/utils/logger';

export function startCronJobs(): void {
  // Auto-generate EOD reports at 6PM every day
  cron.schedule('0 18 * * *', async () => {
    const today = new Date().toISOString().split('T')[0];
    logger.info({ date: today }, 'Cron: triggering EOD pipeline for active users');

    try {
      const activeUsers = await activityRepository.getActiveUsersByDate(today);
      for (const { userId, teamId } of activeUsers) {
        await dispatchIngest({ userId, teamId, date: today });
      }
      logger.info({ count: activeUsers.length }, 'Cron: EOD pipeline dispatched for all active users');
    } catch (err) {
      logger.error({ err }, 'Cron: failed to dispatch EOD pipeline');
    }
  });

  logger.info('Cron jobs registered (EOD at 18:00)');
}
