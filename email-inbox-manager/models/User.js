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
      INSERT INTO users (google_id, email, access_token, refresh_token, token_expiry)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userData.googleId,
      userData.email,
      userData.accessToken,
      userData.refreshToken,
      userData.tokenExpiry
    );
  }

  static updateTokens(userId, accessToken, refreshToken, tokenExpiry) {
    const stmt = db.prepare(`
      UPDATE users 
      SET access_token = ?, refresh_token = ?, token_expiry = ?
      WHERE id = ?
    `);
    return stmt.run(accessToken, refreshToken, tokenExpiry, userId);
  }

  static saveTokens(googleId, accessToken, refreshToken, tokenExpiry) {
    const user = this.findByGoogleId(googleId);
    if (user) {
      return this.updateTokens(user.id, accessToken, refreshToken, tokenExpiry);
    } else {
      return null;
    }
  }
}

module.exports = User;
