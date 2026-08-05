const db = require('../models/database');

class User {
  static findById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }

  static findByGoogleId(googleId) {
    return db.prepare('SELECT * FROM users WHERE google_id = ?').get(googleId);
  }

  static create(userData) {
    const stmt = db.prepare(`
      INSERT INTO users (google_id, email, display_name, avatar_url, access_token, refresh_token)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userData.google_id,
      userData.email,
      userData.display_name,
      userData.avatar_url,
      userData.access_token,
      userData.refresh_token
    );
  }

  static updateTokens(userId, accessToken, refreshToken) {
    const stmt = db.prepare(`
      UPDATE users 
      SET access_token = ?, refresh_token = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(accessToken, refreshToken, userId);
  }

  static getPreference(userId, settingKey) {
    const stmt = db.prepare('SELECT setting_value FROM preferences WHERE user_id = ? AND setting_key = ?');
    const result = stmt.get(userId, settingKey);
    return result ? result.setting_value : null;
  }

  static setPreference(userId, settingKey, settingValue) {
    const stmt = db.prepare(`
      INSERT INTO preferences (user_id, setting_key, setting_value, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, setting_key) DO UPDATE SET
      setting_value = excluded.setting_value,
      updated_at = CURRENT_TIMESTAMP
    `);
    return stmt.run(userId, settingKey, settingValue);
  }

  static getAllPreferences(userId) {
    return db.prepare('SELECT setting_key, setting_value FROM preferences WHERE user_id = ?').all(userId);
  }
}

module.exports = User;
