const db = require('../models/database');

class User {
  static create(userData, callback) {
    const { email, name, google_id, microsoft_id } = userData;
    const sql = `
      INSERT INTO users (email, name, google_id, microsoft_id)
      VALUES (?, ?, ?, ?)
    `;
    db.run(sql, [email, name, google_id || null, microsoft_id || null], function(err) {
      if (err) return callback(err);
      callback(null, { id: this.lastID, ...userData });
    });
  }

  static findByEmail(email, callback) {
    db.get('SELECT * FROM users WHERE email = ?', [email], callback);
  }

  static findById(id, callback) {
    db.get('SELECT * FROM users WHERE id = ?', [id], callback);
  }

  static findByGoogleId(googleId, callback) {
    db.get('SELECT * FROM users WHERE google_id = ?', [googleId], callback);
  }

  static findByMicrosoftId(microsoftId, callback) {
    db.get('SELECT * FROM users WHERE microsoft_id = ?', [microsoftId], callback);
  }

  static updateTokens(userId, tokens, callback) {
    const { google_access_token, google_refresh_token, microsoft_access_token, microsoft_refresh_token } = tokens;
    const sql = `
      UPDATE users 
      SET google_access_token = COALESCE(?, google_access_token),
          google_refresh_token = COALESCE(?, google_refresh_token),
          microsoft_access_token = COALESCE(?, microsoft_access_token),
          microsoft_refresh_token = COALESCE(?, microsoft_refresh_token),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    db.run(sql, [
      google_access_token || null,
      google_refresh_token || null,
      microsoft_access_token || null,
      microsoft_refresh_token || null,
      userId
    ], callback);
  }

  static getAll(callback) {
    db.all('SELECT id, email, name, created_at FROM users', callback);
  }
}

module.exports = User;
