const db = require('../models/database');

class DMLogModel {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO dm_logs (lead_id, tiktok_user_id, message, status, error)
      VALUES (@leadId, @tiktokUserId, @message, @status, @error)
    `);
    
    return stmt.run({
      leadId: data.leadId || null,
      tiktokUserId: data.tiktokUserId,
      message: data.message || null,
      status: data.status || 'pending',
      error: data.error || null,
    });
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM dm_logs WHERE id = ?');
    return stmt.get(id);
  }

  static getByTikTokUserId(tiktokUserId, limit = 10) {
    const stmt = db.prepare(
      'SELECT * FROM dm_logs WHERE tiktok_user_id = ? ORDER BY sent_at DESC LIMIT ?'
    );
    return stmt.all(tiktokUserId, limit);
  }

  static getRecent(limit = 50) {
    const stmt = db.prepare(
      'SELECT * FROM dm_logs ORDER BY sent_at DESC LIMIT ?'
    );
    return stmt.all(limit);
  }

  static getTotalCount() {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM dm_logs');
    return stmt.get().count;
  }

  static getSuccessCount() {
    const stmt = db.prepare("SELECT COUNT(*) as count FROM dm_logs WHERE status = 'success'");
    return stmt.get().count;
  }

  static getErrorCount() {
    const stmt = db.prepare("SELECT COUNT(*) as count FROM dm_logs WHERE status = 'error'");
    return stmt.get().count;
  }

  static getCountInLastHour() {
    const stmt = db.prepare(`
      SELECT COUNT(*) as count FROM dm_logs 
      WHERE sent_at >= datetime('now', '-1 hour')
    `);
    return stmt.get().count;
  }
}

module.exports = DMLogModel;
