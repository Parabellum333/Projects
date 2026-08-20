const db = require('../models/database');

class UserService {
  getUserByTikTokId(tiktokUserId) {
    const stmt = db.prepare('SELECT * FROM users WHERE tiktok_user_id = ?');
    return stmt.get(tiktokUserId);
  }

  getUserById(userId) {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(userId);
  }

  updateUserToken(userId, accessToken, refreshToken, expiresAt) {
    const stmt = db.prepare(`
      UPDATE users 
      SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(accessToken, refreshToken, expiresAt, userId);
  }

  getAllUsers() {
    const stmt = db.prepare('SELECT id, tiktok_user_id, username, display_name, created_at FROM users');
    return stmt.all();
  }
}

module.exports = new UserService();
