const db = require('../models/database');

class LeadModel {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO leads (tiktok_user_id, username, comment_id, comment_text, video_id, dm_sent, dm_sent_at)
      VALUES (@tiktokUserId, @username, @commentId, @commentText, @videoId, @dmSent, @dmSentAt)
      ON CONFLICT(tiktok_user_id) DO UPDATE SET
        username = excluded.username,
        comment_id = excluded.comment_id,
        comment_text = excluded.comment_text,
        video_id = excluded.video_id,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    return stmt.run({
      tiktokUserId: data.tiktokUserId,
      username: data.username,
      commentId: data.commentId || null,
      commentText: data.commentText || null,
      videoId: data.videoId || null,
      dmSent: data.dmSent || 0,
      dmSentAt: data.dmSentAt || null,
    });
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM leads WHERE id = ?');
    return stmt.get(id);
  }

  static getByTikTokUserId(tiktokUserId) {
    const stmt = db.prepare('SELECT * FROM leads WHERE tiktok_user_id = ?');
    return stmt.get(tiktokUserId);
  }

  static markDmSent(leadId) {
    const stmt = db.prepare(`
      UPDATE leads 
      SET dm_sent = 1, dm_sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(leadId);
  }

  static getAll(limit = 100, offset = 0) {
    const stmt = db.prepare('SELECT * FROM leads ORDER BY created_at DESC LIMIT ? OFFSET ?');
    return stmt.all(limit, offset);
  }

  static getTotalCount() {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM leads');
    return stmt.get().count;
  }

  static getDmSentCount() {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM leads WHERE dm_sent = 1');
    return stmt.get().count;
  }

  static getRecentLeads(days = 7) {
    const stmt = db.prepare(`
      SELECT * FROM leads 
      WHERE created_at >= datetime('now', '-' || ? || ' days')
      ORDER BY created_at DESC
    `);
    return stmt.all(days);
  }

  static getStats() {
    const totalLeads = this.getTotalCount();
    const dmSent = this.getDmSentCount();
    const recentLeads = this.getRecentLeads(7);
    const todayLeads = this.getRecentLeads(1).length;
    
    return {
      totalLeads,
      dmSent,
      dmPending: totalLeads - dmSent,
      conversionRate: totalLeads > 0 ? ((dmSent / totalLeads) * 100).toFixed(2) : 0,
      todayLeads,
      recentLeadsCount: recentLeads.length,
    };
  }
}

module.exports = LeadModel;
