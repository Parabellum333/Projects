const db = require('../database/init');

class OutreachMessage {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO outreach_messages (influencer_id, message, status)
      VALUES (@influencer_id, @message, @status)
    `);

    const result = stmt.run(data);
    return this.findById(result.lastInsertRowid);
  }

  static findById(id) {
    return db.prepare(`
      SELECT o.*, i.username, i.platform, i.display_name
      FROM outreach_messages o
      JOIN influencers i ON o.influencer_id = i.id
      WHERE o.id = ?
    `).get(id);
  }

  static findByInfluencerId(influencerId) {
    return db.prepare(`
      SELECT * FROM outreach_messages
      WHERE influencer_id = ?
      ORDER BY created_at DESC
    `).all(influencerId);
  }

  static findAll(limit = 50) {
    return db.prepare(`
      SELECT o.*, i.username, i.platform, i.display_name
      FROM outreach_messages o
      JOIN influencers i ON o.influencer_id = i.id
      ORDER BY o.created_at DESC
      LIMIT ?
    `).all(limit);
  }

  static updateStatus(id, status) {
    db.prepare('UPDATE outreach_messages SET status = ? WHERE id = ?').run(status, id);
    
    if (status === 'sent') {
      db.prepare('UPDATE outreach_messages SET sent_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
    }
    
    return this.findById(id);
  }

  static delete(id) {
    return db.prepare('DELETE FROM outreach_messages WHERE id = ?').run(id);
  }
}

module.exports = OutreachMessage;
