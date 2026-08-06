const db = require('../models/database');

class CommentModel {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO comments (comment_id, tiktok_user_id, username, text, video_id, matched_keywords, processed)
      VALUES (@commentId, @tiktokUserId, @username, @text, @videoId, @matchedKeywords, @processed)
      ON CONFLICT(comment_id) DO UPDATE SET
        processed = excluded.processed,
        matched_keywords = excluded.matched_keywords
    `);
    
    return stmt.run({
      commentId: data.commentId,
      tiktokUserId: data.tiktokUserId,
      username: data.username,
      text: data.text || null,
      videoId: data.videoId || null,
      matchedKeywords: data.matchedKeywords ? JSON.stringify(data.matchedKeywords) : null,
      processed: data.processed || 0,
    });
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM comments WHERE id = ?');
    return stmt.get(id);
  }

  static getByCommentId(commentId) {
    const stmt = db.prepare('SELECT * FROM comments WHERE comment_id = ?');
    return stmt.get(commentId);
  }

  static markAsProcessed(commentId) {
    const stmt = db.prepare(`
      UPDATE comments 
      SET processed = 1 
      WHERE comment_id = ?
    `);
    return stmt.run(commentId);
  }

  static getUnprocessed() {
    const stmt = db.prepare('SELECT * FROM comments WHERE processed = 0 ORDER BY created_at ASC');
    return stmt.all();
  }

  static getTotalCount() {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM comments');
    return stmt.get().count;
  }

  static getProcessedCount() {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM comments WHERE processed = 1');
    return stmt.get().count;
  }
}

module.exports = CommentModel;
