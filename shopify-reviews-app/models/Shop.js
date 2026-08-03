const db = require('./database');

class Shop {
  static findByDomain(shopDomain) {
    const stmt = db.prepare('SELECT * FROM shops WHERE shop_domain = ?');
    return stmt.get(shopDomain);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM shops WHERE id = ?');
    return stmt.get(id);
  }

  static createOrUpdate(shopDomain, accessToken, scope, shopName = null) {
    const existing = this.findByDomain(shopDomain);
    
    if (existing) {
      const stmt = db.prepare(`
        UPDATE shops 
        SET access_token = ?, scope = ?, shop_name = COALESCE(?, shop_name), updated_at = CURRENT_TIMESTAMP
        WHERE shop_domain = ?
      `);
      stmt.run(accessToken, scope, shopName, shopDomain);
      return this.findByDomain(shopDomain);
    } else {
      const stmt = db.prepare(`
        INSERT INTO shops (shop_domain, shop_name, access_token, scope)
        VALUES (?, ?, ?, ?)
      `);
      stmt.run(shopDomain, shopName || shopDomain, accessToken, scope);
      return this.findByDomain(shopDomain);
    }
  }

  static getAll() {
    const stmt = db.prepare('SELECT * FROM shops ORDER BY created_at DESC');
    return stmt.all();
  }

  static delete(shopDomain) {
    const stmt = db.prepare('DELETE FROM shops WHERE shop_domain = ?');
    return stmt.run(shopDomain);
  }
}

module.exports = Shop;
