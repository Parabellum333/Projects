const db = require('../database/init');

class Shop {
  static findByDomain(shopDomain) {
    const stmt = db.prepare('SELECT * FROM shops WHERE shop_domain = ?');
    return stmt.get(shopDomain);
  }

  static create(shopDomain, accessToken, scope) {
    const stmt = db.prepare(`
      INSERT INTO shops (shop_domain, access_token, scope)
      VALUES (?, ?, ?)
    `);
    return stmt.run(shopDomain, accessToken, scope);
  }

  static update(shopDomain, accessToken, scope) {
    const stmt = db.prepare(`
      UPDATE shops 
      SET access_token = ?, scope = ?, updated_at = CURRENT_TIMESTAMP
      WHERE shop_domain = ?
    `);
    return stmt.run(accessToken, scope, shopDomain);
  }

  static upsert(shopDomain, accessToken, scope) {
    const existing = this.findByDomain(shopDomain);
    if (existing) {
      return this.update(shopDomain, accessToken, scope);
    } else {
      return this.create(shopDomain, accessToken, scope);
    }
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM shops WHERE id = ?');
    return stmt.get(id);
  }
}

module.exports = Shop;
