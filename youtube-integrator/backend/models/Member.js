const db = require('../models/database');

class Member {
  static findById(id) {
    return db.prepare('SELECT * FROM members WHERE id = ?').get(id);
  }

  static findByChannelId(channelId) {
    return db.prepare('SELECT * FROM members WHERE channel_id = ? ORDER BY joined_at DESC').all(channelId);
  }

  static create(memberData) {
    const stmt = db.prepare(`
      INSERT INTO members (member_id, channel_id, member_name, member_email, membership_level, joined_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      memberData.member_id,
      memberData.channel_id,
      memberData.member_name,
      memberData.member_email,
      memberData.membership_level,
      memberData.joined_at || new Date().toISOString(),
      memberData.status || 'active'
    );
  }

  static updateStatus(memberId, status) {
    const stmt = db.prepare(`
      UPDATE members SET status = ? WHERE id = ?
    `);
    return stmt.run(status, memberId);
  }

  static getStats(channelId) {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total_members,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_members,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_members
      FROM members
      WHERE channel_id = ?
    `).get(channelId);
    return stats;
  }

  static getByLevel(channelId, level) {
    return db.prepare(`
      SELECT * FROM members 
      WHERE channel_id = ? AND membership_level = ?
      ORDER BY joined_at DESC
    `).all(channelId, level);
  }
}

module.exports = Member;
