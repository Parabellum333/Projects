const db = require('../database/init');

class Alert {
  static getAll(shopId, unreadOnly = false) {
    let query = `
      SELECT a.*, s.name as supplier_name
      FROM alerts a
      JOIN suppliers s ON a.supplier_id = s.id
      WHERE a.shop_id = ?
    `;
    
    if (unreadOnly) {
      query += ' AND a.is_read = 0';
    }
    
    query += ' ORDER BY a.created_at DESC';
    
    const stmt = db.prepare(query);
    return stmt.all(shopId);
  }

  static create(shopId, supplierId, alertType, message) {
    const stmt = db.prepare(`
      INSERT INTO alerts (shop_id, supplier_id, alert_type, message)
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(shopId, supplierId, alertType, message);
  }

  static markAsRead(id, shopId) {
    const stmt = db.prepare(`
      UPDATE alerts SET is_read = 1 WHERE id = ? AND shop_id = ?
    `);
    return stmt.run(id, shopId);
  }

  static markAllAsRead(shopId) {
    const stmt = db.prepare(`
      UPDATE alerts SET is_read = 1 WHERE shop_id = ?
    `);
    return stmt.run(shopId);
  }

  static delete(id, shopId) {
    const stmt = db.prepare('DELETE FROM alerts WHERE id = ? AND shop_id = ?');
    return stmt.run(id, shopId);
  }

  static checkSupplierPerformance(shopId, supplierId, metrics, deliveryThreshold = 14, problemRateThreshold = 20) {
    const alerts = [];
    
    if (!metrics || metrics.total_orders === 0) {
      return alerts;
    }
    
    const avgDeliveryTime = metrics.avg_delivery_time || 0;
    const problemRate = (metrics.problematic_orders / metrics.total_orders) * 100;
    
    // Check delivery time threshold
    if (avgDeliveryTime > deliveryThreshold) {
      alerts.push({
        type: 'slow_delivery',
        message: `Timp mediu de livrare (${avgDeliveryTime.toFixed(1)} zile) depășește pragul de ${deliveryThreshold} zile`
      });
    }
    
    // Check problem rate threshold
    if (problemRate > problemRateThreshold) {
      alerts.push({
        type: 'high_problem_rate',
        message: `Rata de probleme (${problemRate.toFixed(1)}%) depășește pragul de ${problemRateThreshold}%`
      });
    }
    
    // Create alerts in database
    alerts.forEach(alert => {
      this.create(shopId, supplierId, alert.type, alert.message);
    });
    
    return alerts;
  }
}

module.exports = Alert;
