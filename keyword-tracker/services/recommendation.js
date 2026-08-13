const db = require('../models/database');

class RecommendationService {
  static save(keywordId, recommendations) {
    const insertStmt = db.prepare(`
      INSERT INTO recommendations (keyword_id, recommendation_type, content)
      VALUES (?, ?, ?)
    `);

    // Delete old recommendations
    const deleteStmt = db.prepare('DELETE FROM recommendations WHERE keyword_id = ?');
    deleteStmt.run(keywordId);

    // Insert new recommendations
    recommendations.forEach(rec => {
      insertStmt.run(keywordId, rec.type, JSON.stringify(rec));
    });
  }

  static getByKeyword(keywordId) {
    const stmt = db.prepare(`
      SELECT * FROM recommendations
      WHERE keyword_id = ?
      ORDER BY created_at DESC
    `);
    const rows = stmt.all(keywordId);
    
    return rows.map(row => ({
      id: row.id,
      type: row.recommendation_type,
      ...JSON.parse(row.content),
      createdAt: row.created_at
    }));
  }

  static getAllByUser(userId) {
    const stmt = db.prepare(`
      SELECT r.*, k.keyword
      FROM recommendations r
      JOIN keywords k ON r.keyword_id = k.id
      WHERE k.user_id = ?
      ORDER BY r.created_at DESC
    `);
    return stmt.all(userId);
  }
}

module.exports = RecommendationService;
