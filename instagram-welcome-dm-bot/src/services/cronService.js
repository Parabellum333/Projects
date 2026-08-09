const cron = require('node-cron');
const dmService = require('../services/dmService');

class CronService {
  constructor() {
    this.jobs = [];
  }

  // Schedule DM processing job
  scheduleDMJob(schedule = '*/30 * * * *') {
    console.log(`Scheduling DM processing job: ${schedule}`);
    
    const job = cron.schedule(schedule, async () => {
      console.log('Running scheduled DM processing...');
      try {
        await dmService.processNewFollowers();
        console.log('DM processing completed successfully');
      } catch (error) {
        console.error('Error in scheduled DM processing:', error.message);
      }
    });

    this.jobs.push(job);
    return job;
  }

  // Schedule statistics update job
  scheduleStatsJob(schedule = '0 * * * *') {
    console.log(`Scheduling stats update job: ${schedule}`);
    
    const job = cron.schedule(schedule, async () => {
      console.log('Updating statistics...');
      try {
        const stats = await dmService.getStatistics();
        console.log('Statistics updated:', stats.totalDMs, 'total DMs sent');
      } catch (error) {
        console.error('Error updating statistics:', error.message);
      }
    });

    this.jobs.push(job);
    return job;
  }

  // Start all scheduled jobs
  startAll() {
    console.log('Starting all scheduled jobs...');
    this.scheduleDMJob(); // Every 30 minutes
    this.scheduleStatsJob(); // Every hour
  }

  // Stop all scheduled jobs
  stopAll() {
    console.log('Stopping all scheduled jobs...');
    this.jobs.forEach(job => job.stop());
    this.jobs = [];
  }
}

module.exports = new CronService();
