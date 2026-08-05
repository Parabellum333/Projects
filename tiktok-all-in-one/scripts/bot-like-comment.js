#!/usr/bin/env node

const BotService = require('../backend/services/bot-service');
const db = require('../backend/models/database');

async function runBot() {
  console.log('🤖 Starting Auto Like & Comment Bot...\n');
  
  try {
    const database = db.getDb();
    
    // Get active campaigns
    const campaigns = database.prepare(`
      SELECT * FROM campaigns 
      WHERE is_active = 1 
      AND (type = 'like' OR type = 'both' OR type = 'comment')
    `).all();
    
    if (campaigns.length === 0) {
      console.log('No active campaigns found.');
      return;
    }
    
    console.log(`Found ${campaigns.length} active campaign(s)\n`);
    
    for (const campaign of campaigns) {
      console.log(`▶️  Running campaign: ${campaign.name}`);
      console.log(`   Type: ${campaign.type}`);
      console.log(`   Target hashtags: ${campaign.target_hashtags}`);
      
      try {
        await BotService.executeCampaign(campaign);
        console.log(`✅ Campaign completed successfully\n`);
      } catch (error) {
        console.error(`❌ Campaign error:`, error.message);
      }
    }
    
    console.log('\n🎉 All campaigns processed!');
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  } finally {
    await BotService.stop();
    db.close();
  }
}

// Run the bot
runBot().catch(console.error);
