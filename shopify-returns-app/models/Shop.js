const db = require('../config/database');

class Shop {
  static findByDomain(shopDomain) {
    const stmt = db.prepare('SELECT * FROM shops WHERE shop_domain = ?');
    return stmt.get(shopDomain);
  }

  static create(shopDomain, accessToken) {
    const stmt = db.prepare(`
      INSERT INTO shops (shop_domain, access_token) 
      VALUES (?, ?)
      ON CONFLICT(shop_domain) DO UPDATE SET 
        access_token = excluded.access_token,
        updated_at = CURRENT_TIMESTAMP
    `);
    return stmt.run(shopDomain, accessToken);
  }

  static updateAccessToken(shopDomain, accessToken) {
    const stmt = db.prepare(`
      UPDATE shops 
      SET access_token = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE shop_domain = ?
    `);
    return stmt.run(accessToken, shopDomain);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM shops WHERE id = ?');
    return stmt.get(id);
  }
}

module.exports = Shop;
