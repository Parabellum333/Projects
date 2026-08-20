const cron = require('node-cron');
const db = require('../models/database');
const instagramService = require('../services/instagramService');
const emailService = require('../services/emailService');

class SchedulerService {
  constructor() {
    this.postJob = null;
    this.storyJob = null;
    this.reminderJob = null;
  }

  /**
   * Start all scheduled jobs
   */
  start() {
    console.log('Starting scheduler services...');
    
    // Check every minute for posts to publish
    this.postJob = cron.schedule('* * * * *', async () => {
      await this.processScheduledPosts();
    });

    // Check every minute for stories to publish
    this.storyJob = cron.schedule('* * * * *', async () => {
      await this.processScheduledStories();
    });

    // Check every hour for reminders (posts scheduled within next 24 hours)
    this.reminderJob = cron.schedule('0 * * * *', async () => {
      await this.processReminders();
    });

    console.log('Scheduler services started successfully');
  }

  /**
   * Stop all scheduled jobs
   */
  stop() {
    if (this.postJob) {
      this.postJob.stop();
    }
    if (this.storyJob) {
      this.storyJob.stop();
    }
    if (this.reminderJob) {
      this.reminderJob.stop();
    }
    console.log('Scheduler services stopped');
  }

  /**
   * Process scheduled posts
   */
  async processScheduledPosts() {
    try {
      const posts = db.getScheduledPosts();
      
      for (const post of posts) {
        console.log(`Processing post ${post.id} for user ${post.user_id}`);
        
        try {
          // Publish to Instagram
          const result = await instagramService.schedulePost(post.image_url, post.caption);
          
          if (result.success) {
            // Update post status
            db.updatePostStatus(
              post.id, 
              'published', 
              result.mediaId,
              `https://www.instagram.com/p/${result.mediaId}`
            );

            // Get user email
            const user = db.getUserById(post.user_id);
            
            // Send notification email
            if (user && user.email) {
              await emailService.sendPostNotification(user.email, {
                postId: post.id,
                caption: post.caption,
                publishedAt: new Date(),
                permalink: `https://www.instagram.com/p/${result.mediaId}`
              });

              // Create notification in database
              db.createNotification(
                post.user_id,
                post.id,
                null,
                'post_published',
                'Postarea ta a fost publicată cu succes!'
              );
            }

            console.log(`Post ${post.id} published successfully`);
          } else {
            // Mark as failed
            db.updatePostStatus(post.id, 'failed', null, null, result.error);
            
            const user = db.getUserById(post.user_id);
            if (user && user.email) {
              db.createNotification(
                post.user_id,
                post.id,
                null,
                'post_failed',
                `Publicarea postării a eșuat: ${result.error}`
              );
            }
            
            console.error(`Post ${post.id} failed: ${result.error}`);
          }
        } catch (error) {
          console.error(`Error processing post ${post.id}:`, error.message);
          db.updatePostStatus(post.id, 'failed', null, null, error.message);
        }
      }
    } catch (error) {
      console.error('Error in processScheduledPosts:', error.message);
    }
  }

  /**
   * Process scheduled stories
   */
  async processScheduledStories() {
    try {
      const stories = db.getScheduledStories();
      
      for (const story of stories) {
        console.log(`Processing story ${story.id} for user ${story.user_id}`);
        
        try {
          const stickers = story.stickers ? JSON.parse(story.stickers) : [];
          
          // Publish to Instagram
          const result = await instagramService.scheduleStory(story.image_url, stickers);
          
          if (result.success) {
            // Update story status
            db.updateStoryStatus(story.id, 'published', result.mediaId);

            // Get user email
            const user = db.getUserById(story.user_id);
            
            // Send notification email
            if (user && user.email) {
              await emailService.sendStoryNotification(user.email, {
                storyId: story.id,
                publishedAt: new Date()
              });

              // Create notification in database
              db.createNotification(
                story.user_id,
                null,
                story.id,
                'story_published',
                'Povestea ta a fost publicată cu succes!'
              );
            }

            console.log(`Story ${story.id} published successfully`);
          } else {
            // Mark as failed
            db.updateStoryStatus(story.id, 'failed', null, result.error);
            
            const user = db.getUserById(story.user_id);
            if (user && user.email) {
              db.createNotification(
                story.user_id,
                null,
                story.id,
                'story_failed',
                `Publicarea poveștii a eșuat: ${result.error}`
              );
            }
            
            console.error(`Story ${story.id} failed: ${result.error}`);
          }
        } catch (error) {
          console.error(`Error processing story ${story.id}:`, error.message);
          db.updateStoryStatus(story.id, 'failed', null, error.message);
        }
      }
    } catch (error) {
      console.error('Error in processScheduledStories:', error.message);
    }
  }

  /**
   * Process reminder notifications
   */
  async processReminders() {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      
      // Get all users with Instagram accounts
      const stmt = db.db.prepare('SELECT DISTINCT user_id FROM posts WHERE status = "scheduled" AND scheduled_at > ? AND scheduled_at <= ?');
      const userIds = stmt.all(now.toISOString().split('.')[0], tomorrow.toISOString().split('.')[0]);
      
      for (const { user_id } of userIds) {
        const user = db.getUserById(user_id);
        if (!user || !user.email) continue;
        
        // Get upcoming posts for this user
        const upcomingPosts = db.db.prepare(`
          SELECT * FROM posts 
          WHERE user_id = ? AND status = 'scheduled' 
          AND scheduled_at > ? AND scheduled_at <= ?
          ORDER BY scheduled_at ASC
        `).all(user_id, now.toISOString().split('.')[0], tomorrow.toISOString().split('.')[0]);
        
        for (const post of upcomingPosts) {
          // Check if reminder already sent
          const existingReminder = db.db.prepare(`
            SELECT * FROM notifications 
            WHERE user_id = ? AND post_id = ? AND type = 'reminder'
          `).get(user_id, post.id);
          
          if (!existingReminder) {
            await emailService.sendReminderNotification(user.email, {
              postId: post.id,
              caption: post.caption,
              scheduledAt: post.scheduled_at
            });
            
            db.createNotification(
              user_id,
              post.id,
              null,
              'reminder',
              'Reminder pentru postarea programată'
            );
          }
        }
      }
    } catch (error) {
      console.error('Error in processReminders:', error.message);
    }
  }
}

module.exports = new SchedulerService();
