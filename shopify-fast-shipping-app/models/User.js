const db = require('../config/database');

class User {
  static findByShop(shop, callback) {
    db.get('SELECT * FROM users WHERE shopify_shop = ?', [shop], callback);
  }

  static create(shop, accessToken, callback) {
    const sql = `INSERT INTO users (shopify_shop, shopify_access_token) VALUES (?, ?)`;
    db.run(sql, [shop, accessToken], function(err) {
      if (err) return callback(err);
      callback(null, { id: this.lastID, shopify_shop: shop, shopify_access_token: accessToken });
    });
  }

  static updateToken(shop, accessToken, callback) {
    const sql = `UPDATE users SET shopify_access_token = ?, updated_at = CURRENT_TIMESTAMP WHERE shopify_shop = ?`;
    db.run(sql, [accessToken, shop], callback);
  }

  static findById(id, callback) {
    db.get('SELECT * FROM users WHERE id = ?', [id], callback);
  }
}

module.exports = User;
