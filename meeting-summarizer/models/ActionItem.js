const db = require('../models/database');

class ActionItem {
  static create(meetingId, description) {
    const stmt = db.prepare(`
      INSERT INTO action_items (meeting_id, description)
      VALUES (?, ?)
    `);
    return stmt.run(meetingId, description);
  }

  static findByMeetingId(meetingId) {
    const stmt = db.prepare('SELECT * FROM action_items WHERE meeting_id = ? ORDER BY created_at ASC');
    return stmt.all(meetingId);
  }

  static markAsCompleted(id) {
    const stmt = db.prepare(`
      UPDATE action_items 
      SET completed = TRUE
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static markAsIncomplete(id) {
    const stmt = db.prepare(`
      UPDATE action_items 
      SET completed = FALSE
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM action_items WHERE id = ?');
    return stmt.run(id);
  }

  static deleteByMeetingId(meetingId) {
    const stmt = db.prepare('DELETE FROM action_items WHERE meeting_id = ?');
    return stmt.run(meetingId);
  }
}

module.exports = ActionItem;
