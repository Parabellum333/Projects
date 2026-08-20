const db = require('../models/database');

class Meeting {
  static create(userId, title, originalFilename, filePath) {
    const stmt = db.prepare(`
      INSERT INTO meetings (user_id, title, original_filename, file_path, status)
      VALUES (?, ?, ?, ?, 'pending')
    `);
    return stmt.run(userId, title, originalFilename, filePath);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM meetings WHERE id = ?');
    return stmt.get(id);
  }

  static findByUserId(userId) {
    const stmt = db.prepare('SELECT * FROM meetings WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  }

  static updateTranscription(id, transcription) {
    const stmt = db.prepare(`
      UPDATE meetings 
      SET transcription = ?, status = 'transcribed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(transcription, id);
  }

  static updateSummary(id, summary, actionItems) {
    const stmt = db.prepare(`
      UPDATE meetings 
      SET summary = ?, action_items = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(summary, actionItems, id);
  }

  static updateStatus(id, status) {
    const stmt = db.prepare(`
      UPDATE meetings 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(status, id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM meetings WHERE id = ?');
    return stmt.run(id);
  }

  static getPendingMeetings() {
    const stmt = db.prepare("SELECT * FROM meetings WHERE status = 'pending' ORDER BY created_at ASC");
    return stmt.all();
  }

  static countByUser(userId) {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM meetings WHERE user_id = ?');
    return stmt.get(userId).count;
  }
}

module.exports = Meeting;
