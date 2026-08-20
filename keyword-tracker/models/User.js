const db = require('../models/database');

class User {
  static create(email, password) {
    const stmt = db.prepare('INSERT INTO users (email, password) VALUES (?, ?)');
    return stmt.run(email, password);
  }

  static findByEmail(email) {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }

  static updateSubscription(userId, status, startDate, endDate) {
    const stmt = db.prepare(`
      UPDATE users 
      SET subscription_status = ?, subscription_start = ?, subscription_end = ?
      WHERE id = ?
    `);
    return stmt.run(status, startDate, endDate, userId);
  }

  static hasActiveSubscription(userId) {
    const user = this.findById(userId);
    if (!user || user.subscription_status !== 'active') {
      return false;
    }
    const now = new Date();
    const endDate = new Date(user.subscription_end);
    return now <= endDate;
  }
}

module.exports = User;
