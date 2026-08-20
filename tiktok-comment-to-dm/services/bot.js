const config = require('../config');
const LeadModel = require('../models/Lead');
const CommentModel = require('../models/Comment');
const DMLogModel = require('../models/DMLog');
const tiktokService = require('../services/tiktok');

class BotService {
  constructor() {
    this.isRunning = false;
    this.lastDmTime = 0;
    this.dmCountInCurrentPeriod = 0;
    this.rateLimitResetTime = Date.now();
  }

  /**
   * Check if a comment contains any of the configured keywords
   * @param {string} text - The comment text
   * @returns {Object} - { hasKeywords: boolean, matchedKeywords: string[] }
   */
  filterCommentByKeywords(text) {
    if (!text) {
      return { hasKeywords: false, matchedKeywords: [] };
    }

    const lowerText = text.toLowerCase();
    const matchedKeywords = config.bot.keywords.filter(keyword =>
      lowerText.includes(keyword.toLowerCase())
    );

    return {
      hasKeywords: matchedKeywords.length > 0,
      matchedKeywords,
    };
  }

  /**
   * Check rate limiting for DMs
   * @returns {boolean} - true if we can send a DM, false otherwise
   */
  canSendDm() {
    const now = Date.now();
    
    // Reset counter if period has passed
    if (now - this.rateLimitResetTime >= config.rateLimit.rateLimitPeriod) {
      this.dmCountInCurrentPeriod = 0;
      this.rateLimitResetTime = now;
    }

    return this.dmCountInCurrentPeriod < config.rateLimit.dmRateLimit;
  }

  /**
   * Record that a DM was sent for rate limiting
   */
  recordDmSent() {
    this.dmCountInCurrentPeriod++;
    this.lastDmTime = Date.now();
  }

  /**
   * Get remaining DMs in current period
   * @returns {number}
   */
  getRemainingDms() {
    const now = Date.now();
    
    if (now - this.rateLimitResetTime >= config.rateLimit.rateLimitPeriod) {
      return config.rateLimit.dmRateLimit;
    }

    return Math.max(0, config.rateLimit.dmRateLimit - this.dmCountInCurrentPeriod);
  }

  /**
   * Personalize the DM message with user's name and link
   * @param {string} username - The TikTok username
   * @returns {string} - Personalized message
   */
  personalizeMessage(username) {
    let message = config.bot.dmMessage;
    message = message.replace('{username}', username);
    message = message.replace('{link}', config.bot.dmLink);
    return message;
  }

  /**
   * Process a single comment
   * @param {Object} comment - TikTok comment object
   * @returns {Object|null} - Processing result or null if not a lead
   */
  async processComment(comment) {
    try {
      const userId = comment.user?.id || comment.user_id;
      const username = comment.user?.display_name || comment.user?.nickname || 'User';
      const commentId = comment.id;
      const text = comment.text;

      // Check if comment matches keywords
      const { hasKeywords, matchedKeywords } = this.filterCommentByKeywords(text);

      if (!hasKeywords) {
        // Store comment but mark as not a lead
        await CommentModel.create({
          commentId,
          tiktokUserId: userId,
          username,
          text,
          videoId: comment.video_id || config.bot.videoId,
          matchedKeywords: [],
          processed: 1,
        });
        return null;
      }

      // Save comment to database
      await CommentModel.create({
        commentId,
        tiktokUserId: userId,
        username,
        text,
        videoId: comment.video_id || config.bot.videoId,
        matchedKeywords,
        processed: 0,
      });

      // Check if user is already a lead
      let lead = await LeadModel.getByTikTokUserId(userId);

      if (!lead) {
        // Create new lead
        const result = await LeadModel.create({
          tiktokUserId: userId,
          username,
          commentId,
          commentText: text,
          videoId: comment.video_id || config.bot.videoId,
          dmSent: 0,
        });
        lead = await LeadModel.getByTikTokUserId(userId);
      }

      // Check if DM already sent
      if (lead && lead.dm_sent === 1) {
        await CommentModel.markAsProcessed(commentId);
        return { status: 'already_contacted', lead };
      }

      // Check rate limiting
      if (!this.canSendDm()) {
        console.log(`Rate limit reached. ${this.getRemainingDms()} DMs remaining in current period.`);
        return { status: 'rate_limited', lead };
      }

      // Send DM
      const personalizedMessage = this.personalizeMessage(username);
      const dmResult = await tiktokService.sendDirectMessage(userId, personalizedMessage);

      // Log DM attempt
      await DMLogModel.create({
        leadId: lead.id,
        tiktokUserId: userId,
        message: personalizedMessage,
        status: dmResult.success ? 'success' : 'error',
        error: dmResult.error || null,
      });

      if (dmResult.success) {
        // Mark lead as contacted
        await LeadModel.markDmSent(lead.id);
        await CommentModel.markAsProcessed(commentId);
        
        // Record DM for rate limiting
        this.recordDmSent();

        console.log(`✓ DM sent to ${username}`);
        return { status: 'dm_sent', lead, message: personalizedMessage };
      } else {
        console.error(`✗ Failed to send DM to ${username}: ${dmResult.error}`);
        return { status: 'dm_failed', lead, error: dmResult.error };
      }
    } catch (error) {
      console.error('Error processing comment:', error.message);
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Fetch and process all comments for the configured video
   * @returns {Object} - Processing statistics
   */
  async processVideoComments() {
    const stats = {
      totalComments: 0,
      newLeads: 0,
      dmsSent: 0,
      alreadyContacted: 0,
      rateLimited: 0,
      errors: 0,
    };

    try {
      console.log(`Fetching comments for video ${config.bot.videoId}...`);
      
      const comments = await tiktokService.getVideoComments(config.bot.videoId);
      stats.totalComments = comments.length;

      console.log(`Found ${comments.length} comments. Processing...`);

      for (const comment of comments) {
        const result = await this.processComment(comment);

        if (result) {
          switch (result.status) {
            case 'dm_sent':
              stats.dmsSent++;
              stats.newLeads++;
              break;
            case 'already_contacted':
              stats.alreadyContacted++;
              break;
            case 'rate_limited':
              stats.rateLimited++;
              break;
            case 'dm_failed':
            case 'error':
              stats.errors++;
              break;
          }
        }
      }

      console.log('Processing complete:', stats);
      return stats;
    } catch (error) {
      console.error('Error fetching comments:', error.message);
      throw error;
    }
  }

  /**
   * Start the bot to run periodically
   * @param {number} intervalMs - Interval in milliseconds between checks
   */
  start(intervalMs = 60000) {
    if (this.isRunning) {
      console.log('Bot is already running');
      return;
    }

    this.isRunning = true;
    console.log(`Bot started. Checking for new comments every ${intervalMs / 1000} seconds...`);

    // Run immediately
    this.processVideoComments();

    // Set up interval
    this.intervalId = setInterval(() => {
      if (this.isRunning) {
        this.processVideoComments();
      }
    }, intervalMs);
  }

  /**
   * Stop the bot
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('Bot stopped');
  }

  /**
   * Get bot status
   * @returns {Object}
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      remainingDms: this.getRemainingDms(),
      rateLimitResetIn: Math.max(0, 
        Math.ceil((this.rateLimitResetTime + config.rateLimit.rateLimitPeriod - Date.now()) / 1000)
      ),
      lastDmTime: this.lastDmTime,
    };
  }
}

module.exports = new BotService();
