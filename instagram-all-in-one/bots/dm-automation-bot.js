require('dotenv').config();
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');
const AIService = require('../services/aiService');

/**
 * DM Automation Bot
 * Automatically sends personalized DMs based on triggers (keywords, hashtags, mentions)
 */
class DMAutomationBot {
  constructor() {
    this.isActive = false;
    this.checkInterval = null;
  }

  // Start the bot
  start() {
    if (this.isActive) {
      console.log('DM Automation Bot is already running');
      return;
    }

    this.isActive = true;
    console.log('Starting DM Automation Bot...');
    
    // Check for new triggers every 2 minutes
    this.checkInterval = setInterval(() => this.checkAndExecute(), 120000);
  }

  // Stop the bot
  stop() {
    this.isActive = false;
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    console.log('DM Automation Bot stopped');
  }

  // Check for new triggers and execute actions
  async checkAndExecute() {
    try {
      console.log('Checking for DM automation triggers...');
      
      // Get all active automation rules
      const rules = db.prepare(`
        SELECT * FROM dm_automation_rules 
        WHERE is_active = 1 
        ORDER BY priority DESC
      `).all();

      if (rules.length === 0) {
        console.log('No active DM automation rules found');
        return;
      }

      // Process each rule
      for (const rule of rules) {
        await this.processRule(rule);
      }
    } catch (error) {
      console.error('Error in DM Automation Bot:', error.message);
    }
  }

  // Process a single automation rule
  async processRule(rule) {
    try {
      const users = db.prepare('SELECT * FROM users WHERE access_token IS NOT NULL').all();

      for (const user of users) {
        const instagramService = new InstagramService(user.access_token);
        
        switch (rule.trigger_type) {
          case 'keyword':
            await this.checkKeywords(instagramService, user, rule);
            break;
          case 'hashtag':
            await this.checkHashtags(instagramService, user, rule);
            break;
          case 'mention':
            await this.checkMentions(instagramService, user, rule);
            break;
          case 'story_reply':
            await this.checkStoryReplies(instagramService, user, rule);
            break;
        }
      }
    } catch (error) {
      console.error(`Error processing rule ${rule.id}:`, error.message);
    }
  }

  // Check for keywords in comments
  async checkKeywords(instagramService, user, rule) {
    try {
      // Get recent media
      const media = await instagramService.getUserMedia(user.instagram_id, 5);
      
      if (!media.data) return;

      for (const post of media.data) {
        const comments = await instagramService.getMediaComments(post.id, 50);
        
        if (!comments.data) continue;

        for (const comment of comments.data) {
          // Check if comment contains trigger keyword
          if (this.containsKeyword(comment.text, rule.trigger_value)) {
            await this.executeAction(instagramService, user, rule, comment);
          }
        }
      }
    } catch (error) {
      console.error('Error checking keywords:', error.message);
    }
  }

  // Check for hashtag usage
  async checkHashtags(instagramService, user, rule) {
    // Implementation for hashtag-based triggers
    console.log('Checking hashtag triggers:', rule.trigger_value);
  }

  // Check for mentions
  async checkMentions(instagramService, user, rule) {
    // Implementation for mention-based triggers
    console.log('Checking mention triggers');
  }

  // Check for story replies
  async checkStoryReplies(instagramService, user, rule) {
    try {
      const stories = await instagramService.getStoryReplies(user.instagram_id);
      
      if (!stories.data) return;

      for (const story of stories.data) {
        if (story.story_replies && story.story_replies.data) {
          for (const reply of story.story_replies.data) {
            await this.executeAction(instagramService, user, rule, reply, story);
          }
        }
      }
    } catch (error) {
      console.error('Error checking story replies:', error.message);
    }
  }

  // Execute action based on rule
  async executeAction(instagramService, user, rule, triggerData, storyData = null) {
    try {
      // Check if we already processed this trigger recently
      const lastExecuted = rule.last_executed_at ? new Date(rule.last_executed_at) : null;
      const now = new Date();
      
      // Prevent duplicate executions within 1 hour
      if (lastExecuted && (now - lastExecuted) < 3600000) {
        return;
      }

      switch (rule.action_type) {
        case 'send_dm':
          await this.sendAutomatedDM(instagramService, user, rule, triggerData);
          break;
        case 'add_lead':
          await this.addLead(user, rule, triggerData);
          break;
        case 'tag':
          await this.addTag(user, rule, triggerData);
          break;
      }

      // Update rule execution stats
      db.prepare(`
        UPDATE dm_automation_rules 
        SET executions_count = executions_count + 1, 
            last_executed_at = ?
        WHERE id = ?
      `).run(now.toISOString(), rule.id);

    } catch (error) {
      console.error('Error executing action:', error.message);
    }
  }

  // Send automated DM
  async sendAutomatedDM(instagramService, user, rule, triggerData) {
    try {
      const recipientId = triggerData.from?.id || triggerData.from_user_id;
      const username = triggerData.from?.username || triggerData.from_username;
      
      // Personalize the message
      let message = rule.dm_template;
      message = message.replace('{username}', username);
      message = message.replace('{name}', triggerData.from?.name || username);
      
      // Use AI to generate a more personalized version if template is generic
      if (message.length < 50) {
        const variations = await AIService.generateDMTemplate(
          `User commented: ${triggerData.text}`,
          'engaged follower',
          'build relationship'
        );
        message = variations[0] || message;
      }

      // Send the DM
      await instagramService.sendDirectMessage(recipientId, message);

      // Log the DM
      db.prepare(`
        INSERT INTO dm_logs (user_id, recipient_id, recipient_username, message_content, sent_via, trigger_rule_id, status, sent_at)
        VALUES (?, ?, ?, ?, 'automation', ?, 'sent', ?)
      `).run(user.id, recipientId, username, message, rule.id, new Date().toISOString());

      console.log(`DM sent to ${username} via automation rule ${rule.name}`);
    } catch (error) {
      console.error('Error sending automated DM:', error.message);
      
      // Log failed DM
      db.prepare(`
        INSERT INTO dm_logs (user_id, recipient_id, message_content, sent_via, trigger_rule_id, status, error_message, sent_at)
        VALUES (?, ?, ?, 'automation', ?, 'failed', ?, ?)
      `).run(user.id, triggerData.from?.id, rule.dm_template, rule.id, error.message, new Date().toISOString());
    }
  }

  // Add lead from trigger
  async addLead(user, rule, triggerData) {
    try {
      const existingLead = db.prepare(`
        SELECT * FROM leads 
        WHERE instagram_user_id = ? AND user_id = ?
      `).get(triggerData.from?.id || triggerData.from_user_id, user.id);

      if (existingLead) {
        console.log('Lead already exists');
        return;
      }

      db.prepare(`
        INSERT INTO leads (user_id, instagram_user_id, username, full_name, profile_picture_url, source, media_id, comment_text, dm_content, status)
        VALUES (?, ?, ?, ?, ?, 'comment', ?, ?, ?, 'new')
      `).run(
        user.id,
        triggerData.from?.id || triggerData.from_user_id,
        triggerData.from?.username || triggerData.from_username,
        triggerData.from?.name || '',
        triggerData.from?.profile_picture_url || '',
        triggerData.media_id || triggerData.story_media_id,
        triggerData.text || triggerData.reply_text,
        rule.dm_template,
        'new'
      );

      console.log(`New lead added: ${triggerData.from?.username || triggerData.from_username}`);
    } catch (error) {
      console.error('Error adding lead:', error.message);
    }
  }

  // Add tag to user (placeholder - would need custom implementation)
  async addTag(user, rule, triggerData) {
    console.log('Tag functionality - implement based on your tagging system');
  }

  // Check if text contains keyword(s)
  containsKeyword(text, keywordPattern) {
    if (!text || !keywordPattern) return false;
    
    const keywords = keywordPattern.split(',').map(k => k.trim().toLowerCase());
    const textLower = text.toLowerCase();
    
    return keywords.some(keyword => textLower.includes(keyword));
  }
}

module.exports = new DMAutomationBot();
