const puppeteer = require('puppeteer');
const config = require('../config');
const db = require('../models/database');

class BotService {
  constructor() {
    this.browser = null;
    this.running = false;
  }

  async startBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: config.puppeteer.headless,
        executablePath: config.puppeteer.executablePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
    return this.browser;
  }

  async stop() {
    this.running = false;
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async executeCampaign(campaign) {
    this.running = true;
    const database = db.getDb();
    
    try {
      const browser = await this.startBrowser();
      const page = await browser.newPage();
      
      // Login would be required here (session cookies)
      // For demo purposes, we'll simulate the actions
      
      const targets = await this.findTargets(page, campaign);
      
      for (const target of targets) {
        if (!this.running) break;
        
        // Random delay between actions
        const delay = Math.random() * (config.bot.delayMax - config.bot.delayMin) + config.bot.delayMin;
        await this.sleep(delay);
        
        if (campaign.type === 'like' || campaign.type === 'both') {
          await this.performLike(page, target);
          database.prepare('UPDATE campaigns SET total_likes = total_likes + 1 WHERE id = ?').run(campaign.id);
        }
        
        if (campaign.type === 'comment' || campaign.type === 'both') {
          const comment = this.selectCommentTemplate(campaign);
          await this.performComment(page, target, comment);
          database.prepare('UPDATE campaigns SET total_comments = total_comments + 1 WHERE id = ?').run(campaign.id);
        }
      }
      
      await page.close();
    } catch (error) {
      console.error('Bot execution error:', error);
      throw error;
    }
  }

  async findTargets(page, campaign) {
    // Simulate finding videos based on hashtags/keywords
    const hashtags = JSON.parse(campaign.target_hashtags || '[]');
    console.log('Searching for targets with hashtags:', hashtags);
    
    // In production, this would search TikTok and return video URLs
    return [
      { url: 'https://tiktok.com/@user/video/123', type: 'video' },
      { url: 'https://tiktok.com/@user/video/456', type: 'video' }
    ];
  }

  async performLike(page, target) {
    console.log('Liking:', target.url);
    // In production, navigate to URL and click like button
    // await page.goto(target.url);
    // await page.click('button[data-e2e="like-button"]');
  }

  async performComment(page, target, comment) {
    console.log('Commenting on:', target.url, 'with:', comment);
    // In production, navigate and submit comment
    // await page.goto(target.url);
    // await page.type('textarea[placeholder="Add comment..."]', comment);
    // await page.click('button[type="submit"]');
  }

  selectCommentTemplate(campaign) {
    const templates = JSON.parse(campaign.comment_templates || '[]');
    if (templates.length === 0) return 'Great content! 🔥';
    return templates[Math.floor(Math.random() * templates.length)];
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new BotService();
