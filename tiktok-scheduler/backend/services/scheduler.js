const cron = require('node-cron');
const postService = require('../services/postService');
const tiktokService = require('../services/tiktokService');
const emailService = require('../services/emailService');
const reportService = require('../services/reportService');
const db = require('../models/database');

// Task 1: Check and publish scheduled posts (runs every minute)
cron.schedule('* * * * *', async () => {
  console.log('Running scheduled posts check...');
  
  try {
    const scheduledPosts = postService.getScheduledPosts();
    
    for (const post of scheduledPosts) {
      try {
        // Upload to TikTok
        const result = await tiktokService.uploadVideo(
          post.user_id,
          post.video_path,
          post.description,
          post.hashtags
        );

        // Update post status
        postService.updatePostStatus(post.id, 'published', result.data?.id);

        // Get user email from database
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(post.user_id);
        
        // Send notification email
        if (user && user.email) {
          await emailService.sendPostPublishedNotification(user.email, {
            description: post.description,
            tiktokPostId: result.data?.id
          });
        }

        console.log(`Post ${post.id} published successfully`);
      } catch (error) {
        console.error(`Error publishing post ${post.id}:`, error.message);
        // Update status to failed
        postService.updatePostStatus(post.id, 'failed');
      }
    }
  } catch (error) {
    console.error('Error in scheduled posts task:', error);
  }
});

// Task 2: Send pending notifications (runs every 5 minutes)
cron.schedule('*/5 * * * *', async () => {
  console.log('Checking pending notifications...');
  
  try {
    const notifications = emailService.getUnsentNotifications();
    
    for (const notification of notifications) {
      try {
        // In a real app, you would send different types of notifications
        // For now, we just mark them as sent
        emailService.markNotificationAsSent(notification.id);
        console.log(`Notification ${notification.id} processed`);
      } catch (error) {
        console.error(`Error processing notification ${notification.id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in notifications task:', error);
  }
});

// Task 3: Generate and send weekly reports (every Monday at 9 AM)
cron.schedule('0 9 * * 1', async () => {
  console.log('Generating weekly reports...');
  
  try {
    const users = db.prepare('SELECT * FROM users').all();
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    for (const user of users) {
      try {
        const analytics = postService.getUserAnalytics(user.id, startDate, endDate);
        const posts = postService.getAllPosts(user.id);
        const postsPublished = posts.filter(p => 
          p.status === 'published' && 
          new Date(p.scheduled_time) >= new Date(startDate) && 
          new Date(p.scheduled_time) <= new Date(endDate)
        ).length;

        await emailService.sendWeeklyReport(user.email, {
          totalViews: analytics?.total_views || 0,
          totalLikes: analytics?.total_likes || 0,
          totalComments: analytics?.total_comments || 0,
          totalShares: analytics?.total_shares || 0,
          avgEngagementRate: analytics?.avg_engagement_rate || 0,
          followersCount: analytics?.max_followers || 0,
          postsPublished
        });

        console.log(`Weekly report sent to user ${user.id}`);
      } catch (error) {
        console.error(`Error sending weekly report to user ${user.id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in weekly reports task:', error);
  }
});

// Task 4: Generate and send monthly reports (1st of each month at 10 AM)
cron.schedule('0 10 1 * *', async () => {
  console.log('Generating monthly reports...');
  
  try {
    const users = db.prepare('SELECT * FROM users').all();
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    for (const user of users) {
      try {
        const analytics = postService.getUserAnalytics(user.id, startDate, endDate);
        const topPosts = postService.getDailyAnalytics(user.id, 10);

        await emailService.sendMonthlyReport(user.email, {
          totalViews: analytics?.total_views || 0,
          totalLikes: analytics?.total_likes || 0,
          totalComments: analytics?.total_comments || 0,
          totalShares: analytics?.total_shares || 0,
          avgEngagementRate: analytics?.avg_engagement_rate || 0,
          followersCount: analytics?.max_followers || 0,
          topPosts
        });

        console.log(`Monthly report sent to user ${user.id}`);
      } catch (error) {
        console.error(`Error sending monthly report to user ${user.id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in monthly reports task:', error);
  }
});

// Task 5: Refresh expired tokens (runs every hour)
cron.schedule('0 * * * *', async () => {
  console.log('Checking for expired tokens...');
  
  try {
    const now = Date.now();
    const users = db.prepare('SELECT * FROM users WHERE token_expires_at < ?').all(now + 3600000); // 1 hour buffer
    
    for (const user of users) {
      try {
        if (user.refresh_token) {
          await tiktokService.refreshAccessToken(user.id, user.refresh_token);
          console.log(`Token refreshed for user ${user.id}`);
        }
      } catch (error) {
        console.error(`Error refreshing token for user ${user.id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in token refresh task:', error);
  }
});

console.log('Cron jobs initialized successfully');
