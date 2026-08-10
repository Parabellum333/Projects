const db = require('../database/init');
const openaiService = require('./openaiService');
const googleAdsService = require('./googleAdsService');
const metaAdsService = require('./metaAdsService');
const tiktokAdsService = require('./tiktokAdsService');

class CampaignService {
  constructor() {
    this.platforms = {
      google_ads: googleAdsService,
      meta_ads: metaAdsService,
      tiktok_ads: tiktokAdsService
    };
  }

  async processCommand(message) {
    // Step 1: Interpret the command using OpenAI
    const interpretation = await openaiService.interpretCommand(message);

    if (!interpretation.success) {
      return {
        success: false,
        error: 'Nu am putut interpreta comanda. Te rog reformulează.'
      };
    }

    const { platform, action_type, parameters } = interpretation.data;

    // Step 2: Save command to database
    const commandData = {
      user_message: message,
      ai_response: JSON.stringify(interpretation.data),
      platform: platform !== 'general' ? platform : null,
      action_type: action_type !== 'chat' ? action_type : null,
      status: 'processing'
    };

    await this.saveCommand(commandData);

    // Step 3: Execute action on appropriate platform
    let platformResponse = {};

    if (platform !== 'general' && this.platforms[platform]) {
      const platformService = this.platforms[platform];

      switch (action_type) {
        case 'create_campaign':
          platformResponse = await platformService.createCampaign(parameters);
          break;
        case 'update_budget':
          platformResponse = await platformService.updateBudget(
            parameters.campaign_id,
            parameters.budget
          );
          break;
        case 'pause_campaign':
          platformResponse = await platformService.pauseCampaign(parameters.campaign_id);
          break;
        case 'get_analytics':
          platformResponse = await platformService.getAnalytics(parameters.campaign_id);
          break;
        default:
          platformResponse = {
            success: true,
            message: 'Acțiune recunoscută dar nu este implementată complet.'
          };
      }

      // Update command status
      await this.updateCommandStatus(
        platformResponse.success ? 'completed' : 'failed',
        JSON.stringify(platformResponse)
      );
    } else {
      platformResponse = {
        success: true,
        message: 'Mesaj general - nu necesită acțiune pe platforme.'
      };
    }

    // Step 4: Generate natural language response
    const response = await openaiService.generateResponse(interpretation.data, platformResponse);

    return {
      success: true,
      interpretation: interpretation.data,
      platformResponse,
      response,
      timestamp: new Date().toISOString()
    };
  }

  saveCommand(commandData) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO commands (user_message, ai_response, platform, action_type, status)
        VALUES (?, ?, ?, ?, ?)
      `;
      db.run(sql, [
        commandData.user_message,
        commandData.ai_response,
        commandData.platform,
        commandData.action_type,
        commandData.status
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, ...commandData });
        }
      });
    });
  }

  updateCommandStatus(status, result) {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE commands
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = (SELECT MAX(id) FROM commands)
      `;
      db.run(sql, [status], (err) => {
        if (err) {
          reject(err);
        } else {
          resolve({ status, result });
        }
      });
    });
  }

  getCommandHistory(limit = 50) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT * FROM commands
        ORDER BY created_at DESC
        LIMIT ?
      `;
      db.all(sql, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  getCampaigns(platform = null) {
    return new Promise((resolve, reject) => {
      let sql = 'SELECT * FROM campaigns';
      const params = [];

      if (platform) {
        sql += ' WHERE platform = ?';
        params.push(platform);
      }

      sql += ' ORDER BY created_at DESC';

      db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  saveCampaign(campaignData) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO campaigns (name, platform, budget, status)
        VALUES (?, ?, ?, ?)
      `;
      db.run(sql, [
        campaignData.name,
        campaignData.platform,
        campaignData.budget,
        campaignData.status || 'active'
      ], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, ...campaignData });
        }
      });
    });
  }

  saveChatMessage(sender, message) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO chat_messages (sender, message)
        VALUES (?, ?)
      `;
      db.run(sql, [sender, message], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, sender, message });
        }
      });
    });
  }

  getChatMessages(limit = 100) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT * FROM chat_messages
        ORDER BY timestamp ASC
        LIMIT ?
      `;
      db.all(sql, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }
}

module.exports = new CampaignService();
