const db = require('../models/database');

class DeArrowTitle {
  static findById(id) {
    return db.prepare('SELECT * FROM dearrow_titles WHERE id = ?').get(id);
  }

  static findByVideoId(videoId) {
    return db.prepare('SELECT * FROM dearrow_titles WHERE video_id = ?').all(videoId);
  }

  static create(titleData) {
    const stmt = db.prepare(`
      INSERT INTO dearrow_titles (video_id, original_title, community_title, votes, is_selected)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      titleData.video_id,
      titleData.original_title,
      titleData.community_title,
      titleData.votes || 0,
      titleData.is_selected || 0
    );
  }

  static updateVotes(titleId, voteChange) {
    const stmt = db.prepare(`
      UPDATE dearrow_titles SET votes = votes + ? WHERE id = ?
    `);
    return stmt.run(voteChange, titleId);
  }

  static selectTitle(titleId) {
    // First deselect all titles for this video
    const title = this.findById(titleId);
    if (!title) return null;

    const deselectStmt = db.prepare(`
      UPDATE dearrow_titles SET is_selected = 0 WHERE video_id = ?
    `);
    deselectStmt.run(title.video_id);

    // Then select the specified title
    const selectStmt = db.prepare(`
      UPDATE dearrow_titles SET is_selected = 1 WHERE id = ?
    `);
    return selectStmt.run(titleId);
  }

  static getBestForVideo(videoId) {
    return db.prepare(`
      SELECT * FROM dearrow_titles 
      WHERE video_id = ? 
      ORDER BY votes DESC, is_selected DESC
      LIMIT 1
    `).get(videoId);
  }
}

module.exports = DeArrowTitle;
