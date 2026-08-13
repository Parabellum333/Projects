const db = require('../models/database');

class User {
  static create(email, password, name) {
    const stmt = db.prepare(`
      INSERT INTO users (email, password, name)
      VALUES (?, ?, ?)
    `);
    return stmt.run(email, password, name);
  }

  static findByEmail(email) {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }

  static updateSubscriptionStatus(userId, status, endDate) {
    const stmt = db.prepare(`
      UPDATE users 
      SET subscription_status = ?, subscription_end_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(status, endDate, userId);
  }

  static hasActiveSubscription(userId) {
    const user = this.findById(userId);
    if (!user) return false;
    
    if (user.subscription_status !== 'active') return false;
    
    const endDate = new Date(user.subscription_end_date);
    const now = new Date();
    return endDate > now;
  }
}

module.exports = User;
