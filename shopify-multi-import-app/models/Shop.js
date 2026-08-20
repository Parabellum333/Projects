require('dotenv').config();
const db = require('../db/init');

class Shop {
  static findById(id) {
    return db.prepare('SELECT * FROM shops WHERE id = ?').get(id);
  }

  static findByDomain(domain) {
    return db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(domain);
  }

  static findAll() {
    return db.prepare('SELECT * FROM shops ORDER BY created_at DESC').all();
  }

  static createOrUpdate(shopDomain, accessToken, scope) {
    const existing = this.findByDomain(shopDomain);
    
    if (existing) {
      return db.prepare(`
        UPDATE shops 
        SET access_token = ?, scope = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE shop_domain = ?
      `).run(accessToken, scope, shopDomain);
    } else {
      return db.prepare(`
        INSERT INTO shops (shop_domain, access_token, scope) 
        VALUES (?, ?, ?)
      `).run(shopDomain, accessToken, scope);
    }
  }

  static delete(id) {
    return db.prepare('DELETE FROM shops WHERE id = ?').run(id);
  }
}

module.exports = Shop;
