const db = require('../config/database');

class NotificationCache {
  static findByShopId(shopId, limit = 50) {
    const stmt = db.prepare(`
      SELECT * FROM notifications_cache 
      WHERE shop_id = ? 
      ORDER BY created_at DESC 
      LIMIT ?
    `);
    return stmt.all(shopId, limit);
  }

  static add(shopId, notificationData) {
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO notifications_cache 
        (shop_id, order_id, customer_name, product_name, product_image, variant_title, quantity, total_price, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);
      stmt.run(
        shopId,
        notificationData.order_id,
        notificationData.customer_name || 'Cineva',
        notificationData.product_name,
        notificationData.product_image || null,
        notificationData.variant_title || '',
        notificationData.quantity || 1,
        notificationData.total_price || '0'
      );
      return true;
    } catch (error) {
      console.error('Error adding notification:', error);
      return false;
    }
  }

  static deleteOld(shopId, daysToKeep = 7) {
    const stmt = db.prepare(`
      DELETE FROM notifications_cache 
      WHERE shop_id = ? AND created_at < datetime('now', '-' || ? || ' days')
    `);
    return stmt.run(shopId, daysToKeep);
  }

  static clearByShopId(shopId) {
    const stmt = db.prepare('DELETE FROM notifications_cache WHERE shop_id = ?');
    return stmt.run(shopId);
  }

  static getRecent(shopId, minutes = 60) {
    const stmt = db.prepare(`
      SELECT * FROM notifications_cache 
      WHERE shop_id = ? AND created_at >= datetime('now', '-' || ? || ' minutes')
      ORDER BY created_at DESC
    `);
    return stmt.all(shopId, minutes);
  }
}

module.exports = NotificationCache;
