const db = require('../database/init');

class FitScore {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO fit_scores (influencer_id, campaign_criteria, fit_score, score_breakdown)
      VALUES (@influencer_id, @campaign_criteria, @fit_score, @score_breakdown)
    `);

    const result = stmt.run(data);
    return this.findById(result.lastInsertRowid);
  }

  static findById(id) {
    return db.prepare(`
      SELECT f.*, i.username, i.platform, i.display_name
      FROM fit_scores f
      JOIN influencers i ON f.influencer_id = i.id
      WHERE f.id = ?
    `).get(id);
  }

  static findByInfluencerId(influencerId) {
    return db.prepare(`
      SELECT * FROM fit_scores
      WHERE influencer_id = ?
      ORDER BY created_at DESC
    `).all(influencerId);
  }

  static findAll(limit = 50) {
    return db.prepare(`
      SELECT f.*, i.username, i.platform, i.display_name
      FROM fit_scores f
      JOIN influencers i ON f.influencer_id = i.id
      ORDER BY f.fit_score DESC
      LIMIT ?
    `).all(limit);
  }

  static getBestFitForCampaign(campaignCriteria, limit = 10) {
    return db.prepare(`
      SELECT f.*, i.username, i.platform, i.display_name, i.followers, i.niche, i.country
      FROM fit_scores f
      JOIN influencers i ON f.influencer_id = i.id
      WHERE f.campaign_criteria = ?
      ORDER BY f.fit_score DESC
      LIMIT ?
    `).all(campaignCriteria, limit);
  }

  static delete(id) {
    return db.prepare('DELETE FROM fit_scores WHERE id = ?').run(id);
  }
}

module.exports = FitScore;
