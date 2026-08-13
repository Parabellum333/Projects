const db = require('../models/database');

class Ranking {
  static create(keywordId, position, url) {
    const stmt = db.prepare('INSERT INTO rankings (keyword_id, position, url) VALUES (?, ?, ?)');
    return stmt.run(keywordId, position, url);
  }

  static findByKeyword(keywordId, limit = 30) {
    const stmt = db.prepare(`
      SELECT * FROM rankings
      WHERE keyword_id = ?
      ORDER BY checked_at DESC
      LIMIT ?
    `);
    return stmt.all(keywordId, limit);
  }

  static getLatest(keywordId) {
    const stmt = db.prepare(`
      SELECT * FROM rankings
      WHERE keyword_id = ?
      ORDER BY checked_at DESC
      LIMIT 1
    `);
    return stmt.get(keywordId);
  }

  static deleteOld(keywordId, daysToKeep = 90) {
    const stmt = db.prepare(`
      DELETE FROM rankings
      WHERE keyword_id = ?
      AND checked_at < datetime('now', '-' || ? || ' days')
    `);
    return stmt.run(keywordId, daysToKeep);
  }
}

module.exports = Ranking;
