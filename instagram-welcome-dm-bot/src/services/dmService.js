const db = require('../models/database');
const instagramService = require('../services/instagramService');

class DMService {
  constructor() {
    this.landingPageURL = process.env.LANDING_PAGE_URL || 'https://example.com';
    this.abTestRatio = parseInt(process.env.AB_TEST_RATIO) || 50;
    
    // A/B Test message variants
    this.messageVariants = {
      A: `👋 Bun venit! Mulțumim că ne urmărești!\n\nAvem o ofertă specială pentru tine: ${this.landingPageURL}\n\nNu ezita să ne contactezi dacă ai întrebări!`,
      B: `Salut! 🎉 Suntem încântați să te avem ca follower!\n\nCheck out oferta noastră exclusivă: ${this.landingPageURL}\n\nRăspundem rapid la orice mesaj!`
    };
  }

  // Determine which variant to use based on A/B test ratio
  selectVariant() {
    const random = Math.random() * 100;
    return random < this.abTestRatio ? 'A' : 'B';
  }

  // Get message by variant
  getMessage(variant) {
    return this.messageVariants[variant] || this.messageVariants.A;
  }

  // Process and send DM to a follower
  async sendWelcomeDM(followerId, username) {
    try {
      // Check if already received DM
      const hasReceived = await db.hasReceivedDM(followerId);
      if (hasReceived) {
        console.log(`Follower ${username} already received DM`);
        return { success: false, reason: 'already_sent' };
      }

      // Select A/B test variant
      const variant = this.selectVariant();
      const message = this.getMessage(variant);

      // Validate message
      instagramService.validateMessage(message);

      // Send DM via Instagram API
      const result = await instagramService.sendDM(followerId, message);

      // Log to database
      await db.logDMSent(followerId, username, variant);
      await db.updateABTestStats(variant, 'sent_count');
      await db.markFollowerDMSent(followerId);

      console.log(`DM sent to ${username} (variant ${variant})`);
      return { 
        success: true, 
        variant, 
        messageId: result?.message_id 
      };

    } catch (error) {
      console.error(`Error sending DM to ${username}:`, error.message);
      return { 
        success: false, 
        reason: 'error', 
        error: error.message 
      };
    }
  }

  // Process all new followers
  async processNewFollowers() {
    try {
      console.log('Starting to process new followers...');
      
      // Get followers from Instagram
      const followers = await instagramService.getFollowers();
      console.log(`Found ${followers.length} followers`);

      let sentCount = 0;
      let skippedCount = 0;
      let errorCount = 0;

      for (const follower of followers) {
        // Upsert follower in database
        await db.upsertFollower(follower.id, follower.username);

        // Check if DM already sent
        const hasReceived = await db.hasReceivedDM(follower.id);
        if (hasReceived) {
          skippedCount++;
          continue;
        }

        // Send welcome DM
        const result = await this.sendWelcomeDM(follower.id, follower.username);
        
        if (result.success) {
          sentCount++;
        } else if (result.reason !== 'already_sent') {
          errorCount++;
        } else {
          skippedCount++;
        }

        // Rate limiting - wait between requests
        await this.sleep(1000);
      }

      console.log(`Processing complete: ${sentCount} sent, ${skippedCount} skipped, ${errorCount} errors`);
      
      return {
        total: followers.length,
        sent: sentCount,
        skipped: skippedCount,
        errors: errorCount
      };

    } catch (error) {
      console.error('Error processing followers:', error.message);
      throw error;
    }
  }

  // Utility function for delays
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get statistics for dashboard
  async getStatistics() {
    const stats = await db.getDashboardStats();
    const abStats = await db.getABTestStats();

    // Calculate conversion rates
    const variantA = abStats.find(s => s.variant === 'A') || { sent_count: 0, opened_count: 0, clicked_count: 0 };
    const variantB = abStats.find(s => s.variant === 'B') || { sent_count: 0, opened_count: 0, clicked_count: 0 };

    return {
      totalDMs: stats.totalDMs,
      totalFollowers: stats.totalFollowers,
      recentDMs: stats.recentDMs,
      abTestResults: {
        variantA: {
          sent: variantA.sent_count,
          opened: variantA.opened_count,
          clicked: variantA.clicked_count,
          openRate: variantA.sent_count > 0 ? ((variantA.opened_count / variantA.sent_count) * 100).toFixed(2) : 0,
          clickRate: variantA.sent_count > 0 ? ((variantA.clicked_count / variantA.sent_count) * 100).toFixed(2) : 0
        },
        variantB: {
          sent: variantB.sent_count,
          opened: variantB.opened_count,
          clicked: variantB.clicked_count,
          openRate: variantB.sent_count > 0 ? ((variantB.opened_count / variantB.sent_count) * 100).toFixed(2) : 0,
          clickRate: variantB.sent_count > 0 ? ((variantB.clicked_count / variantB.sent_count) * 100).toFixed(2) : 0
        }
      }
    };
  }
}

module.exports = new DMService();
