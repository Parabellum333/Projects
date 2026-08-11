const db = require('../database/init');

class Supplier {
  static getAll(shopId) {
    const stmt = db.prepare('SELECT * FROM suppliers WHERE shop_id = ? ORDER BY name');
    return stmt.all(shopId);
  }

  static getById(id, shopId) {
    const stmt = db.prepare('SELECT * FROM suppliers WHERE id = ? AND shop_id = ?');
    return stmt.get(id, shopId);
  }

  static create(shopId, name, email = null, phone = null, notes = null) {
    const stmt = db.prepare(`
      INSERT INTO suppliers (shop_id, name, email, phone, notes)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(shopId, name, email, phone, notes);
  }

  static update(id, shopId, name, email, phone, notes, isActive = 1) {
    const stmt = db.prepare(`
      UPDATE suppliers 
      SET name = ?, email = ?, phone = ?, notes = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND shop_id = ?
    `);
    return stmt.run(name, email, phone, notes, isActive ? 1 : 0, id, shopId);
  }

  static delete(id, shopId) {
    const stmt = db.prepare('DELETE FROM suppliers WHERE id = ? AND shop_id = ?');
    return stmt.run(id, shopId);
  }

  static getPerformanceMetrics(supplierId, shopId) {
    const stmt = db.prepare(`
      SELECT 
        COUNT(*) as total_orders,
        AVG(delivery_time_days) as avg_delivery_time,
        SUM(CASE WHEN has_problems = 1 THEN 1 ELSE 0 END) as problematic_orders,
        AVG(total_price) as avg_order_cost,
        MIN(order_date) as first_order,
        MAX(order_date) as last_order
      FROM orders
      WHERE supplier_id = ? AND shop_id = ?
    `);
    return stmt.get(supplierId, shopId);
  }

  static calculateScore(metrics) {
    if (!metrics || metrics.total_orders === 0) {
      return 0;
    }

    // Score calculation:
    // - Delivery time score (40 points): Lower is better
    // - Problem rate score (40 points): Lower is better
    // - Order volume score (20 points): More orders = more reliability
    
    const avgDeliveryTime = metrics.avg_delivery_time || 0;
    const problemRate = (metrics.problematic_orders / metrics.total_orders) * 100;
    
    // Delivery time score (assume 30 days is worst, 0 days is best)
    const deliveryScore = Math.max(0, 40 - (avgDeliveryTime / 30) * 40);
    
    // Problem rate score (100% problems = 0 points, 0% problems = 40 points)
    const problemScore = 40 - (problemRate / 100) * 40;
    
    // Volume score (logarithmic scale, max 20 points)
    const volumeScore = Math.min(20, Math.log(metrics.total_orders + 1) * 5);
    
    const totalScore = Math.round(deliveryScore + problemScore + volumeScore);
    return Math.max(0, Math.min(100, totalScore));
  }
}

module.exports = Supplier;
