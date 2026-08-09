const cron = require('node-cron');
const instagramService = require('./instagramService');
const statsModel = require('../models/stats');

class CronScheduler {
    constructor() {
        this.jobs = [];
    }

    // Initialize all scheduled jobs
    init() {
        // Sync Instagram data every day at 9:00 AM
        const dailySyncJob = cron.schedule('0 9 * * *', async () => {
            console.log('[CRON] Running daily Instagram sync...');
            await instagramService.syncTodayData();
            console.log('[CRON] Daily sync completed');
        }, {
            scheduled: true,
            timezone: 'Europe/Bucharest'
        });

        // Check for threshold violations every 6 hours
        const thresholdCheckJob = cron.schedule('0 */6 * * *', async () => {
            console.log('[CRON] Checking follower threshold...');
            const todayStats = statsModel.getTodayStats();
            if (todayStats) {
                await instagramService.checkThresholdNotifications(todayStats.followers_count);
            }
        }, {
            scheduled: true,
            timezone: 'Europe/Bucharest'
        });

        // Cleanup old data every Sunday at midnight
        const cleanupJob = cron.schedule('0 0 * * 0', () => {
            console.log('[CRON] Cleaning up old statistics...');
            statsModel.cleanupOldStats(365);
            console.log('[CRON] Cleanup completed');
        }, {
            scheduled: true,
            timezone: 'Europe/Bucharest'
        });

        this.jobs = [dailySyncJob, thresholdCheckJob, cleanupJob];

        console.log('[CRON] All scheduled jobs initialized');
    }

    // Manually trigger daily sync
    async runDailySync() {
        console.log('[MANUAL] Running manual Instagram sync...');
        const result = await instagramService.syncTodayData();
        console.log('[MANUAL] Manual sync completed:', result);
        return result;
    }

    // Stop all jobs
    stop() {
        this.jobs.forEach(job => job.stop());
        console.log('[CRON] All jobs stopped');
    }

    // Get job status
    getStatus() {
        return this.jobs.map((job, index) => ({
            name: ['Daily Sync', 'Threshold Check', 'Cleanup'][index],
            running: job.getStatus().running
        }));
    }
}

module.exports = new CronScheduler();
