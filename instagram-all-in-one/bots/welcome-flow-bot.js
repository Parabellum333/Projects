require('dotenv').config();
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');

/**
 * Welcome DM Flow Bot
 * Automatically sends welcome DMs to new followers
 */
class WelcomeFlowBot {
  constructor() {
    this.isActive = false;
    this.checkInterval = null;
    this.lastFollowerCheck = new Date();
  }

  // Start the bot
  start() {
    if (this.isActive) {
      console.log('Welcome Flow Bot is already running');
      return;
    }

    this.isActive = true;
    console.log('Starting Welcome Flow Bot...');
    
    // Check for new followers every 30 minutes
    this.checkInterval = setInterval(() => this.checkNewFollowers(), 1800000);
  }

  // Stop the bot
  stop() {
    this.isActive = false;
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    console.log('Welcome Flow Bot stopped');
  }

  // Check for new followers
  async checkNewFollowers() {
    try {
      console.log('Checking for new followers...');
      
      const users = db.prepare(`
        SELECT * FROM users 
        WHERE access_token IS NOT NULL 
        AND is_business_account = 1
      `).all();

      for (const user of users) {
        await this.processUserFollowers(user);
      }
    } catch (error) {
      console.error('Error checking new followers:', error.message);
    }
  }

  // Process followers for a user
  async processUserFollowers(user) {
    try {
      const instagramService = new InstagramService(user.access_token);
      
      // Get current followers
      const followersData = await instagramService.getFollowers(user.instagram_id, 100);
      
      if (!followersData.data) return;

      // Get active welcome flows
      const welcomeFlows = db.prepare(`
        SELECT * FROM welcome_flows 
        WHERE user_id = ? AND is_active = 1
      `).all(user.id);

      if (welcomeFlows.length === 0) return;

      // Check each follower
      for (const follower of followersData.data) {
        await this.processFollower(user, follower, instagramService, welcomeFlows);
      }

      // Update last check time
      this.lastFollowerCheck = new Date();
    } catch (error) {
      console.error('Error processing followers:', error.message);
    }
  }

  // Process individual follower
  async processFollower(user, follower, instagramService, welcomeFlows) {
    try {
      // Check if follower is new (not in database or followed after last check)
      const existingFollower = db.prepare(`
        SELECT * FROM followers 
        WHERE user_id = ? AND instagram_user_id = ?
      `).get(user.id, follower.id);

      const isNewFollower = !existingFollower || 
        (existingFollower && !existingFollower.is_following);

      if (!isNewFollower) return;

      // Update/add follower record
      db.prepare(`
        INSERT OR REPLACE INTO followers 
        (user_id, instagram_user_id, username, full_name, profile_picture_url, is_following, followed_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      `).run(
        user.id,
        follower.id,
        follower.username,
        follower.name || '',
        follower.profile_picture_url || '',
        new Date().toISOString(),
        new Date().toISOString()
      );

      // Send welcome DM if flow exists
      for (const flow of welcomeFlows) {
        await this.sendWelcomeDM(instagramService, user, follower, flow);
      }

      console.log(`Welcome DM sent to new follower: ${follower.username}`);
    } catch (error) {
      console.error('Error processing follower:', error.message);
    }
  }

  // Send welcome DM based on flow
  async sendWelcomeDM(instagramService, user, follower, flow) {
    try {
      // Parse message sequence
      const messages = JSON.parse(flow.message_sequence || '[]');
      
      if (messages.length === 0) return;

      // Get first message
      const firstMessage = messages[0];
      
      // Personalize message
      let messageContent = firstMessage.text || '';
      messageContent = messageContent.replace('{username}', follower.username);
      messageContent = messageContent.replace('{name}', follower.name || follower.username);

      // Check delay
      const delayMinutes = flow.delay_minutes || 5;
      const delayMs = delayMinutes * 60 * 1000;

      // Schedule message with delay
      setTimeout(async () => {
        try {
          await instagramService.sendDirectMessage(follower.id, messageContent);
          
          // Log the DM
          db.prepare(`
            INSERT INTO dm_logs (user_id, recipient_id, recipient_username, message_content, sent_via, status, sent_at)
            VALUES (?, ?, ?, ?, 'welcome_flow', 'sent', ?)
          `).run(
            user.id,
            follower.id,
            follower.username,
            messageContent,
            new Date().toISOString()
          );
        } catch (error) {
          console.error('Error sending welcome DM:', error.message);
        }
      }, delayMs);

      // Schedule subsequent messages if any
      for (let i = 1; i < messages.length; i++) {
        const message = messages[i];
        const additionalDelay = (message.delay_hours || 0) * 60 * 60 * 1000;
        
        setTimeout(async () => {
          try {
            let msgContent = message.text || '';
            msgContent = msgContent.replace('{username}', follower.username);
            
            await instagramService.sendDirectMessage(follower.id, msgContent);
            
            db.prepare(`
              INSERT INTO dm_logs (user_id, recipient_id, recipient_username, message_content, sent_via, status, sent_at)
              VALUES (?, ?, ?, ?, 'welcome_flow', 'sent', ?)
            `).run(
              user.id,
              follower.id,
              follower.username,
              msgContent,
              new Date().toISOString()
            );
          } catch (error) {
            console.error('Error sending follow-up DM:', error.message);
          }
        }, delayMs + additionalDelay);
      }
    } catch (error) {
      console.error('Error in welcome flow:', error.message);
    }
  }

  // Manually trigger welcome DM for specific user
  async triggerWelcomeDM(userId, followerId) {
    try {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      if (!user || !user.access_token) {
        throw new Error('User not found or not authenticated');
      }

      const instagramService = new InstagramService(user.access_token);
      const follower = await instagramService.getUserProfile(followerId);
      
      const welcomeFlows = db.prepare(`
        SELECT * FROM welcome_flows 
        WHERE user_id = ? AND is_active = 1
      `).all(user.id);

      if (welcomeFlows.length === 0) {
        throw new Error('No active welcome flows');
      }

      for (const flow of welcomeFlows) {
        await this.sendWelcomeDM(instagramService, user, follower, flow);
      }

      return { success: true };
    } catch (error) {
      console.error('Error triggering welcome DM:', error.message);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new WelcomeFlowBot();
