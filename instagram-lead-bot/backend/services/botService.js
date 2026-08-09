const instagramService = require('./instagramService');
const leadService = require('./leadService');

class BotService {
  constructor() {
    this.isRunning = false;
    this.processedComments = new Set();
    this.pollInterval = null;
  }

  /**
   * Start the bot monitoring
   */
  start(postId, pollIntervalMinutes = 5) {
    if (this.isRunning) {
      console.log('Bot is already running');
      return false;
    }

    this.isRunning = true;
    leadService.logAction('BOT_STARTED', `Post ID: ${postId}, Interval: ${pollIntervalMinutes}min`);
    console.log(`Bot started monitoring post: ${postId}`);

    // Run immediately
    this.checkComments(postId);

    // Set interval for periodic checks
    this.pollInterval = setInterval(() => {
      this.checkComments(postId);
    }, pollIntervalMinutes * 60 * 1000);

    return true;
  }

  /**
   * Stop the bot monitoring
   */
  stop() {
    if (!this.isRunning) {
      console.log('Bot is not running');
      return false;
    }

    this.isRunning = false;
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    leadService.logAction('BOT_STOPPED', 'Bot stopped by user');
    console.log('Bot stopped');
    return true;
  }

  /**
   * Check comments for a post
   */
  async checkComments(postId) {
    try {
      console.log(`Checking comments for post: ${postId}`);
      const comments = await instagramService.getPostComments(postId);

      let newLeadsCount = 0;

      for (const comment of comments) {
        // Skip if already processed
        if (this.processedComments.has(comment.id)) {
          continue;
        }

        // Mark as processed
        this.processedComments.add(comment.id);

        // Check if comment matches any keyword
        const matchedKeyword = leadService.matchKeyword(comment.text);
        
        if (matchedKeyword) {
          console.log(`Keyword "${matchedKeyword}" matched in comment by ${comment.username}`);

          // Save lead
          const leadData = {
            instagram_user_id: comment.from?.id || comment.username,
            username: comment.username,
            full_name: comment.from?.name || null,
            comment_text: comment.text,
            comment_id: comment.id,
            post_id: postId,
            keyword_matched: matchedKeyword
          };

          const saved = leadService.saveLead(leadData);
          
          if (saved) {
            newLeadsCount++;
            
            // Send DM automatically
            await this.sendAutomatedDM(comment.from?.id, comment.username, comment.id);
          }
        }
      }

      if (newLeadsCount > 0) {
        leadService.logAction('COMMENTS_CHECKED', `Found ${newLeadsCount} new leads`);
        console.log(`Found ${newLeadsCount} new leads`);
      }

    } catch (error) {
      console.error('Error checking comments:', error.message);
      leadService.logAction('ERROR_CHECKING_COMMENTS', error.message);
    }
  }

  /**
   * Send automated DM to user
   */
  async sendAutomatedDM(userId, username, commentId) {
    try {
      if (!userId) {
        console.log('Cannot send DM: User ID not available');
        return false;
      }

      // Get default DM template
      const template = leadService.getDefaultDMTemplate();
      
      if (!template) {
        console.log('No DM template configured');
        return false;
      }

      // Replace placeholders in template
      let message = template.template;
      message = message.replace('{username}', username);
      message = message.replace('{link}', process.env.OFFER_LINK || 'https://example.com/offer');

      // Send DM
      await instagramService.sendDM(userId, message);

      // Mark DM as sent
      leadService.markDMSent(commentId, true);
      
      leadService.logAction('DM_SENT', `To: ${username}, Template: ${template.name}`);
      console.log(`DM sent to ${username}`);
      
      return true;
    } catch (error) {
      console.error('Error sending DM:', error.message);
      leadService.logAction('DM_FAILED', `To: ${username}, Error: ${error.message}`);
      return false;
    }
  }

  /**
   * Manually process a single comment
   */
  async processComment(commentData) {
    const matchedKeyword = leadService.matchKeyword(commentData.text);
    
    if (matchedKeyword) {
      const leadData = {
        instagram_user_id: commentData.userId,
        username: commentData.username,
        full_name: commentData.fullName || null,
        comment_text: commentData.text,
        comment_id: commentData.commentId || `manual_${Date.now()}`,
        post_id: commentData.postId,
        keyword_matched: matchedKeyword
      };

      leadService.saveLead(leadData);
      
      if (commentData.sendDM !== false) {
        await this.sendAutomatedDM(commentData.userId, commentData.username, leadData.comment_id);
      }

      return { success: true, keyword: matchedKeyword };
    }

    return { success: false, reason: 'No keyword matched' };
  }

  /**
   * Get bot status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      processedCommentsCount: this.processedComments.size,
      uptime: this.isRunning ? 'active' : 'stopped'
    };
  }

  /**
   * Clear processed comments cache (for testing or re-processing)
   */
  clearCache() {
    this.processedComments.clear();
    leadService.logAction('CACHE_CLEARED', 'Processed comments cache cleared');
    return true;
  }
}

module.exports = new BotService();
