const db = require('./database');

class Campaign {
  static getAll(filters = {}) {
    let query = 'SELECT * FROM campaigns WHERE 1=1';
    const params = [];

    if (filters.channel) {
      query += ' AND channel = ?';
      params.push(filters.channel);
    }

    if (filters.startDate) {
      query += ' AND date >= ?';
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ' AND date <= ?';
      params.push(filters.endDate);
    }

    query += ' ORDER BY date DESC';

    return db.prepare(query).all(...params);
  }

  static insert(campaignData) {
    const stmt = db.prepare(`
      INSERT INTO campaigns (channel, campaign_name, date, spend, impressions, clicks, conversions, revenue)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    return stmt.run(
      campaignData.channel,
      campaignData.campaign_name,
      campaignData.date,
      campaignData.spend,
      campaignData.impressions || null,
      campaignData.clicks || null,
      campaignData.conversions || null,
      campaignData.revenue || null
    );
  }

  static insertMany(campaigns) {
    const insertStmt = db.prepare(`
      INSERT INTO campaigns (channel, campaign_name, date, spend, impressions, clicks, conversions, revenue)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((campaigns) => {
      for (const campaign of campaigns) {
        insertStmt.run(
          campaign.channel,
          campaign.campaign_name || '',
          campaign.date,
          campaign.spend,
          campaign.impressions || null,
          campaign.clicks || null,
          campaign.conversions || null,
          campaign.revenue || null
        );
      }
    });

    insertMany(campaigns);
  }

  static getAggregatedByChannel() {
    const query = `
      SELECT 
        channel,
        SUM(spend) as total_spend,
        SUM(impressions) as total_impressions,
        SUM(clicks) as total_clicks,
        SUM(conversions) as total_conversions,
        SUM(revenue) as total_revenue,
        COUNT(*) as campaign_count,
        AVG(spend) as avg_spend,
        AVG(revenue) as avg_revenue
      FROM campaigns
      GROUP BY channel
    `;

    return db.prepare(query).all();
  }

  static getDailyStats(days = 30) {
    const query = `
      SELECT 
        date,
        channel,
        SUM(spend) as spend,
        SUM(revenue) as revenue,
        SUM(conversions) as conversions
      FROM campaigns
      WHERE date >= date('now', ?)
      GROUP BY date, channel
      ORDER BY date ASC
    `;

    return db.prepare(query).all(`-${days} days`);
  }

  static deleteAll() {
    return db.exec('DELETE FROM campaigns');
  }
}

module.exports = Campaign;
