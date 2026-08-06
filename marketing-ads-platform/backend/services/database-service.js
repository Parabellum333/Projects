const db = require('../database/init-db');

class DatabaseService {
  // Users
  static createUser(email, passwordHash, role = 'user') {
    const stmt = db.prepare(`
      INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)
    `);
    return stmt.run(email, passwordHash, role);
  }

  static getUserByEmail(email) {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  static getUserById(id) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }

  // Brands
  static createBrand(userId, brandData) {
    const stmt = db.prepare(`
      INSERT INTO brands (user_id, name, voice_tone, brand_guidelines, logo_url, website_url, industry, target_audience)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      brandData.name,
      brandData.voiceTone || null,
      brandData.brandGuidelines || null,
      brandData.logoUrl || null,
      brandData.websiteUrl || null,
      brandData.industry || null,
      brandData.targetAudience || null
    );
  }

  static getBrandsByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM brands WHERE user_id = ?');
    return stmt.all(userId);
  }

  static getBrandById(id) {
    const stmt = db.prepare('SELECT * FROM brands WHERE id = ?');
    return stmt.get(id);
  }

  static updateBrand(id, brandData) {
    const fields = [];
    const values = [];
    
    Object.keys(brandData).forEach(key => {
      if (brandData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(brandData[key]);
      }
    });
    
    if (fields.length === 0) return null;
    
    values.push(id);
    const stmt = db.prepare(`UPDATE brands SET ${fields.join(', ')} WHERE id = ?`);
    return stmt.run(...values);
  }

  // Campaigns
  static createCampaign(userId, campaignData) {
    const stmt = db.prepare(`
      INSERT INTO campaigns (user_id, brand_id, name, platform, status, budget, start_date, end_date, objective, targeting)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      campaignData.brandId || null,
      campaignData.name,
      campaignData.platform,
      campaignData.status || 'draft',
      campaignData.budget || null,
      campaignData.startDate || null,
      campaignData.endDate || null,
      campaignData.objective || null,
      campaignData.targeting ? JSON.stringify(campaignData.targeting) : null
    );
  }

  static getCampaignsByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM campaigns WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  }

  static getCampaignById(id) {
    const stmt = db.prepare('SELECT * FROM campaigns WHERE id = ?');
    return stmt.get(id);
  }

  static updateCampaign(id, campaignData) {
    const fields = [];
    const values = [];
    
    Object.keys(campaignData).forEach(key => {
      if (campaignData[key] !== undefined) {
        const dbKey = key === 'brandId' ? 'brand_id' : key === 'startDate' ? 'start_date' : key === 'endDate' ? 'end_date' : key;
        if (key === 'targeting') {
          fields.push(`${dbKey} = ?`);
          values.push(JSON.stringify(campaignData[key]));
        } else {
          fields.push(`${dbKey} = ?`);
          values.push(campaignData[key]);
        }
      }
    });
    
    if (fields.length === 0) return null;
    
    values.push(id);
    const stmt = db.prepare(`UPDATE campaigns SET ${fields.join(', ')} WHERE id = ?`);
    return stmt.run(...values);
  }

  // Ads
  static createAd(campaignId, adData) {
    const stmt = db.prepare(`
      INSERT INTO ads (campaign_id, headline, description, ad_copy, image_url, video_url, status, variations, ab_test_group)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      campaignId,
      adData.headline || null,
      adData.description || null,
      adData.adCopy || null,
      adData.imageUrl || null,
      adData.videoUrl || null,
      adData.status || 'draft',
      adData.variations ? JSON.stringify(adData.variations) : null,
      adData.abTestGroup || null
    );
  }

  static getAdsByCampaignId(campaignId) {
    const stmt = db.prepare('SELECT * FROM ads WHERE campaign_id = ?');
    return stmt.all(campaignId);
  }

  static getAdById(id) {
    const stmt = db.prepare('SELECT * FROM ads WHERE id = ?');
    return stmt.get(id);
  }

  static updateAdPerformance(id, metrics) {
    const stmt = db.prepare(`
      UPDATE ads SET performance_metrics = ? WHERE id = ?
    `);
    return stmt.run(JSON.stringify(metrics), id);
  }

  // Influencers
  static createInfluencer(userId, influencerData) {
    const stmt = db.prepare(`
      INSERT INTO influencers (user_id, platform, username, full_name, followers_count, engagement_rate, niche, contact_email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      influencerData.platform,
      influencerData.username,
      influencerData.fullName || null,
      influencerData.followersCount || null,
      influencerData.engagementRate || null,
      influencerData.niche || null,
      influencerData.contactEmail || null
    );
  }

  static getInfluencersByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM influencers WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  }

  static updateInfluencerOutreach(id, status, notes = null) {
    const stmt = db.prepare(`
      UPDATE influencers 
      SET outreach_status = ?, notes = ?, last_contacted = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(status, notes, id);
  }

  // Content Schedule
  static scheduleContent(userId, contentData) {
    const stmt = db.prepare(`
      INSERT INTO content_schedule (user_id, brand_id, platform, content_type, content, media_urls, scheduled_time)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      contentData.brandId || null,
      contentData.platform,
      contentData.contentType,
      contentData.content,
      contentData.mediaUrls ? JSON.stringify(contentData.mediaUrls) : null,
      contentData.scheduledTime
    );
  }

  static getScheduledContentByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM content_schedule WHERE user_id = ? AND status = "scheduled" ORDER BY scheduled_time ASC');
    return stmt.all(userId);
  }

  static markContentAsPosted(id, performanceData = null) {
    const stmt = db.prepare(`
      UPDATE content_schedule 
      SET status = 'posted', posted_at = CURRENT_TIMESTAMP, performance_data = ?
      WHERE id = ?
    `);
    return stmt.run(performanceData ? JSON.stringify(performanceData) : null, id);
  }

  // Budget Allocations
  static createBudgetAllocation(userId, allocationData) {
    const stmt = db.prepare(`
      INSERT INTO budget_allocations (user_id, total_budget, allocation_data, prediction_confidence, period_start, period_end)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      allocationData.totalBudget,
      JSON.stringify(allocationData.allocationData),
      allocationData.predictionConfidence || null,
      allocationData.periodStart,
      allocationData.periodEnd
    );
  }

  static getBudgetAllocationsByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM budget_allocations WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  }

  // Traffic Analysis
  static recordTrafficAnalysis(campaignId, analysisData) {
    const stmt = db.prepare(`
      INSERT INTO traffic_analysis (campaign_id, total_clicks, valid_clicks, suspicious_clicks, bot_traffic_percentage, ai_agent_traffic_percentage, analysis_data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      campaignId,
      analysisData.totalClicks,
      analysisData.validClicks,
      analysisData.suspiciousClicks,
      analysisData.botTrafficPercentage,
      analysisData.aiAgentTrafficPercentage,
      JSON.stringify(analysisData.analysisData)
    );
  }

  static getTrafficAnalysisByCampaignId(campaignId) {
    const stmt = db.prepare('SELECT * FROM traffic_analysis WHERE campaign_id = ? ORDER BY analyzed_at DESC LIMIT 10');
    return stmt.all(campaignId);
  }

  // Audit Reports
  static createAuditReport(userId, reportData) {
    const stmt = db.prepare(`
      INSERT INTO audit_reports (user_id, campaign_id, platform, report_type, findings, recommendations, pdf_path)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      reportData.campaignId || null,
      reportData.platform,
      reportData.reportType,
      reportData.findings ? JSON.stringify(reportData.findings) : null,
      reportData.recommendations ? JSON.stringify(reportData.recommendations) : null,
      reportData.pdfPath || null
    );
  }

  static getAuditReportsByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM audit_reports WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  }

  // Chat Sessions
  static createChatSession(userId, sessionId) {
    const stmt = db.prepare(`
      INSERT INTO chat_sessions (user_id, session_id, messages, actions_taken)
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(userId, sessionId, JSON.stringify([]), JSON.stringify([]));
  }

  static getChatSession(sessionId) {
    const stmt = db.prepare('SELECT * FROM chat_sessions WHERE session_id = ?');
    return stmt.get(sessionId);
  }

  static updateChatSession(sessionId, messages, actionsTaken) {
    const stmt = db.prepare(`
      UPDATE chat_sessions 
      SET messages = ?, actions_taken = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE session_id = ?
    `);
    return stmt.run(JSON.stringify(messages), JSON.stringify(actionsTaken), sessionId);
  }

  // API Logs
  static logApiCall(userId, service, action, requestData, responseData, statusCode, errorMessage = null) {
    const stmt = db.prepare(`
      INSERT INTO api_logs (user_id, service, action, request_data, response_data, status_code, error_message)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId || null,
      service,
      action,
      requestData ? JSON.stringify(requestData) : null,
      responseData ? JSON.stringify(responseData) : null,
      statusCode,
      errorMessage
    );
  }

  static getApiLogsByUserId(userId, limit = 50) {
    const stmt = db.prepare('SELECT * FROM api_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?');
    return stmt.all(userId, limit);
  }
}

module.exports = DatabaseService;
