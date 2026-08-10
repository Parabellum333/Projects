require('dotenv').config();
const db = require('./init');

class ShopService {
  static createShop(shopName, shopDomain, accessToken, scope) {
    const stmt = db.prepare(`
      INSERT INTO shops (shop_name, shop_domain, access_token, scope)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(shop_domain) DO UPDATE SET
        access_token = excluded.access_token,
        scope = excluded.scope,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    const result = stmt.run(shopName, shopDomain, accessToken, scope);
    
    // Initialize default loyalty settings
    if (result.changes > 0) {
      const shopId = this.getShopByDomain(shopDomain).id;
      this.initializeLoyaltySettings(shopId);
      this.initializeWidgetSettings(shopId);
    }
    
    return result;
  }

  static getShopByDomain(domain) {
    const stmt = db.prepare('SELECT * FROM shops WHERE shop_domain = ?');
    return stmt.get(domain.toLowerCase());
  }

  static getShopById(id) {
    const stmt = db.prepare('SELECT * FROM shops WHERE id = ?');
    return stmt.get(id);
  }

  static deleteShop(shopDomain) {
    const stmt = db.prepare('DELETE FROM shops WHERE shop_domain = ?');
    return stmt.run(shopDomain);
  }

  static initializeLoyaltySettings(shopId) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO loyalty_settings (shop_id)
      VALUES (?)
    `);
    return stmt.run(shopId);
  }

  static initializeWidgetSettings(shopId) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO widget_settings (shop_id)
      VALUES (?)
    `);
    return stmt.run(shopId);
  }
}

module.exports = ShopService;
