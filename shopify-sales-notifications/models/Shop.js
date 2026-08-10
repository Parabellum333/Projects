const db = require('../config/database');

class Shop {
  static findByDomain(domain) {
    const stmt = db.prepare('SELECT * FROM shops WHERE shop_domain = ?');
    return stmt.get(domain);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM shops WHERE id = ?');
    return stmt.get(id);
  }

  static createOrUpdate(shopData, accessToken) {
    const existing = this.findByDomain(shopData.domain);
    
    if (existing) {
      const stmt = db.prepare(`
        UPDATE shops 
        SET shop_name = ?, access_token = ?, scope = ?, updated_at = CURRENT_TIMESTAMP
        WHERE shop_domain = ?
      `);
      stmt.run(shopData.name, accessToken, shopData.scope || '', shopData.domain);
      return this.findByDomain(shopData.domain);
    } else {
      const stmt = db.prepare(`
        INSERT INTO shops (shop_domain, shop_name, access_token, scope)
        VALUES (?, ?, ?, ?)
      `);
      stmt.run(shopData.domain, shopData.name, accessToken, shopData.scope || '');
      return this.findByDomain(shopData.domain);
    }
  }

  static getAll() {
    const stmt = db.prepare('SELECT * FROM shops ORDER BY created_at DESC');
    return stmt.all();
  }
}

module.exports = Shop;
