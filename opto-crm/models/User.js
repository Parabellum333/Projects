const db = require('../config/database');

class User {
  static create(email, password, clinicName) {
    const stmt = db.prepare(`
      INSERT INTO users (email, password, clinic_name) 
      VALUES (?, ?, ?)
    `);
    return stmt.run(email, password, clinicName);
  }

  static findByEmail(email) {
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }

  static activateSubscription(userId, startDate, endDate) {
    const stmt = db.prepare(`
      UPDATE users 
      SET subscription_active = 1, 
          subscription_start = ?, 
          subscription_end = ? 
      WHERE id = ?
    `);
    return stmt.run(startDate, endDate, userId);
  }

  static checkSubscription(userId) {
    const stmt = db.prepare(`
      SELECT subscription_active, subscription_end 
      FROM users 
      WHERE id = ?
    `);
    const user = stmt.get(userId);
    
    if (!user || !user.subscription_active) {
      return false;
    }

    const endDate = new Date(user.subscription_end);
    const now = new Date();
    
    return now <= endDate;
  }
}

module.exports = User;
