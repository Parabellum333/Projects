const db = require('../models/database');

class Summary {
  static findById(id) {
    return db.prepare('SELECT * FROM summaries WHERE id = ?').get(id);
  }

  static findByVideoId(videoId) {
    return db.prepare('SELECT * FROM summaries WHERE video_id = ?').get(videoId);
  }

  static create(summaryData) {
    const stmt = db.prepare(`
      INSERT INTO summaries (video_id, summary_text, key_points)
      VALUES (?, ?, ?)
    `);
    return stmt.run(
      summaryData.video_id,
      summaryData.summary_text,
      summaryData.key_points
    );
  }

  static update(videoId, summaryData) {
    const stmt = db.prepare(`
      UPDATE summaries 
      SET summary_text = ?, key_points = ?, generated_at = CURRENT_TIMESTAMP
      WHERE video_id = ?
    `);
    return stmt.run(
      summaryData.summary_text,
      summaryData.key_points,
      videoId
    );
  }

  static getRecent(limit = 20) {
    return db.prepare('SELECT * FROM summaries ORDER BY generated_at DESC LIMIT ?').all(limit);
  }
}

module.exports = Summary;
