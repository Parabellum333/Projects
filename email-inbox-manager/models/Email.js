const db = require('../models/database');

class Email {
  static findAllByUser(userId, options = {}) {
    let query = 'SELECT * FROM emails WHERE user_id = ?';
    const params = [userId];

    if (options.category) {
      query += ' AND category = ?';
      params.push(options.category);
    }

    if (options.urgencyLevel) {
      query += ' AND urgency_level = ?';
      params.push(options.urgencyLevel);
    }

    query += ' ORDER BY received_at DESC';

    if (options.limit) {
      query += ' LIMIT ?';
      params.push(options.limit);
    }

    return db.prepare(query).all(...params);
  }

  static findById(id) {
    return db.prepare('SELECT * FROM emails WHERE id = ?').get(id);
  }

  static findByGmailId(gmailId) {
    return db.prepare('SELECT * FROM emails WHERE gmail_id = ?').get(gmailId);
  }

  static create(emailData) {
    const stmt = db.prepare(`
      INSERT INTO emails (user_id, gmail_id, subject, sender, recipient, body, category, urgency_level, is_read, received_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      emailData.userId,
      emailData.gmailId,
      emailData.subject,
      emailData.sender,
      emailData.recipient,
      emailData.body,
      emailData.category,
      emailData.urgencyLevel,
      emailData.isRead || 0,
      emailData.receivedAt
    );
  }

  static markAsRead(id) {
    const stmt = db.prepare('UPDATE emails SET is_read = 1 WHERE id = ?');
    return stmt.run(id);
  }

  static updateCategory(id, category, urgencyLevel) {
    const stmt = db.prepare(`
      UPDATE emails 
      SET category = ?, urgency_level = ?
      WHERE id = ?
    `);
    return stmt.run(category, urgencyLevel, id);
  }

  static getStatsByUser(userId, startDate, endDate) {
    const query = `
      SELECT 
        COUNT(*) as total_emails,
        SUM(CASE WHEN category = 'urgent' THEN 1 ELSE 0 END) as urgent_count,
        SUM(CASE WHEN category = 'social' THEN 1 ELSE 0 END) as social_count,
        SUM(CASE WHEN category = 'promotions' THEN 1 ELSE 0 END) as promotions_count,
        SUM(CASE WHEN category = 'spam' THEN 1 ELSE 0 END) as spam_count
      FROM emails
      WHERE user_id = ?
      AND received_at BETWEEN ? AND ?
    `;
    return db.prepare(query).get(userId, startDate, endDate);
  }

  static getRecentEmails(userId, limit = 10) {
    return db.prepare(`
      SELECT * FROM emails 
      WHERE user_id = ? 
      ORDER BY received_at DESC 
      LIMIT ?
    `).all(userId, limit);
  }
}

module.exports = Email;
