const db = require('../models/database');

class Keyword {
  static create(userId, keyword, location = 'Romania') {
    const stmt = db.prepare('INSERT INTO keywords (user_id, keyword, location) VALUES (?, ?, ?)');
    return stmt.run(userId, keyword, location);
  }

  static findByUser(userId) {
    const stmt = db.prepare('SELECT * FROM keywords WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM keywords WHERE id = ?');
    return stmt.get(id);
  }

  static delete(id, userId) {
    const stmt = db.prepare('DELETE FROM keywords WHERE id = ? AND user_id = ?');
    return stmt.run(id, userId);
  }

  static countByUser(userId) {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM keywords WHERE user_id = ?');
    const result = stmt.get(userId);
    return result.count;
  }

  static getWithRankings(userId) {
    const stmt = db.prepare(`
      SELECT k.*, 
        (SELECT r.position FROM rankings r WHERE r.keyword_id = k.id ORDER BY r.checked_at DESC LIMIT 1) as latest_position,
        (SELECT r.url FROM rankings r WHERE r.keyword_id = k.id ORDER BY r.checked_at DESC LIMIT 1) as latest_url,
        (SELECT r.checked_at FROM rankings r WHERE r.keyword_id = k.id ORDER BY r.checked_at DESC LIMIT 1) as last_checked
      FROM keywords k
      WHERE k.user_id = ?
      ORDER BY k.created_at DESC
    `);
    return stmt.all(userId);
  }

  static getRankingHistory(keywordId, days = 30) {
    const stmt = db.prepare(`
      SELECT position, checked_at
      FROM rankings
      WHERE keyword_id = ?
      ORDER BY checked_at DESC
      LIMIT ?
    `);
    return stmt.all(keywordId, days);
  }
}

module.exports = Keyword;
