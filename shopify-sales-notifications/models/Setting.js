const db = require('../config/database');

class Setting {
  static findByShopId(shopId) {
    const stmt = db.prepare('SELECT * FROM settings WHERE shop_id = ?');
    return stmt.get(shopId);
  }

  static createDefault(shopId) {
    const existing = this.findByShopId(shopId);
    
    if (!existing) {
      const stmt = db.prepare(`
        INSERT INTO settings (shop_id) VALUES (?)
      `);
      stmt.run(shopId);
      return this.findByShopId(shopId);
    }
    
    return existing;
  }

  static update(shopId, settingsData) {
    const existing = this.findByShopId(shopId);
    
    if (existing) {
      const stmt = db.prepare(`
        UPDATE settings 
        SET enabled = ?,
            notification_text = ?,
            emoji = ?,
            bg_color = ?,
            text_color = ?,
            display_time = ?,
            position = ?,
            show_image = ?,
            max_notifications = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE shop_id = ?
      `);
      stmt.run(
        settingsData.enabled !== undefined ? settingsData.enabled : 1,
        settingsData.notification_text || '{customer} a cumpărat {product}',
        settingsData.emoji || '🛒',
        settingsData.bg_color || '#2c3e50',
        settingsData.text_color || '#ffffff',
        settingsData.display_time || 5000,
        settingsData.position || 'bottom-left',
        settingsData.show_image !== undefined ? settingsData.show_image : 1,
        settingsData.max_notifications || 5,
        shopId
      );
      return this.findByShopId(shopId);
    } else {
      return this.createDefault(shopId);
    }
  }

  static deleteByShopId(shopId) {
    const stmt = db.prepare('DELETE FROM settings WHERE shop_id = ?');
    return stmt.run(shopId);
  }
}

module.exports = Setting;
