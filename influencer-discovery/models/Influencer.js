const db = require('../database/init');

class Influencer {
  static findAll(filters = {}) {
    let query = 'SELECT * FROM influencers WHERE 1=1';
    const params = [];

    if (filters.platform) {
      query += ' AND platform = ?';
      params.push(filters.platform);
    }

    if (filters.niche) {
      query += ' AND niche = ?';
      params.push(filters.niche);
    }

    if (filters.country) {
      query += ' AND country = ?';
      params.push(filters.country);
    }

    if (filters.minFollowers) {
      query += ' AND followers >= ?';
      params.push(filters.minFollowers);
    }

    if (filters.maxFollowers) {
      query += ' AND followers <= ?';
      params.push(filters.maxFollowers);
    }

    query += ' ORDER BY followers DESC';

    return db.prepare(query).all(...params);
  }

  static findById(id) {
    return db.prepare('SELECT * FROM influencers WHERE id = ?').get(id);
  }

  static findByUsername(platform, username) {
    return db.prepare('SELECT * FROM influencers WHERE platform = ? AND username = ?').get(platform, username);
  }

  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO influencers (platform, username, display_name, followers, niche, country, email, profile_url, avatar_url, engagement_rate, avg_views)
      VALUES (@platform, @username, @display_name, @followers, @niche, @country, @email, @profile_url, @avatar_url, @engagement_rate, @avg_views)
    `);

    const result = stmt.run(data);
    return this.findById(result.lastInsertRowid);
  }

  static update(id, data) {
    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(data)) {
      fields.push(`${key} = ?`);
      values.push(value);
    }

    values.push(id);

    db.prepare(`UPDATE influencers SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  static delete(id) {
    return db.prepare('DELETE FROM influencers WHERE id = ?').run(id);
  }

  static getUniqueNiches() {
    return db.prepare('SELECT DISTINCT niche FROM influencers WHERE niche IS NOT NULL ORDER BY niche').all().map(row => row.niche);
  }

  static getCountries() {
    return db.prepare('SELECT DISTINCT country FROM influencers WHERE country IS NOT NULL ORDER BY country').all().map(row => row.country);
  }
}

module.exports = Influencer;
