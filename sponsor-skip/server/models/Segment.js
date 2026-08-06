const db = require('../database');

const SegmentModel = {
  findAllByVideoId(videoId) {
    const stmt = db.prepare('SELECT * FROM segments WHERE videoId = ? ORDER BY startTime ASC');
    return stmt.all(videoId);
  },

  create({ videoId, startTime, endTime, category }) {
    const stmt = db.prepare(`
      INSERT INTO segments (videoId, startTime, endTime, category, votes)
      VALUES (?, ?, ?, ?, 0)
    `);
    const result = stmt.run(videoId, startTime, endTime, category);
    return this.getById(result.lastInsertRowid);
  },

  getById(id) {
    const stmt = db.prepare('SELECT * FROM segments WHERE id = ?');
    return stmt.get(id);
  },

  updateVotes(id, votes) {
    const stmt = db.prepare(`
      UPDATE segments 
      SET votes = ?, updatedAt = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(votes, id);
    return this.getById(id);
  },

  delete(id) {
    const stmt = db.prepare('DELETE FROM segments WHERE id = ?');
    return stmt.run(id);
  },

  findAll(limit = 100, offset = 0) {
    const stmt = db.prepare('SELECT * FROM segments ORDER BY createdAt DESC LIMIT ? OFFSET ?');
    return stmt.all(limit, offset);
  },

  getStats() {
    const totalSegments = db.prepare('SELECT COUNT(*) as count FROM segments').get();
    const byCategory = db.prepare(`
      SELECT category, COUNT(*) as count, AVG(votes) as avgVotes 
      FROM segments 
      GROUP BY category
    `).all();
    const recentSubmissions = db.prepare(`
      SELECT * FROM segments 
      ORDER BY createdAt DESC 
      LIMIT 10
    `).all();

    return {
      totalSegments: totalSegments.count,
      byCategory,
      recentSubmissions
    };
  }
};

module.exports = SegmentModel;
