const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class ReturnRequest {
  static create(data) {
    const requestId = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO return_requests (
        request_id, shop_id, order_id, customer_id, customer_email, 
        customer_name, items, reason, status, refund_amount, 
        refund_type, shipping_cost, is_free_return
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
    `);
    
    return stmt.run(
      requestId,
      data.shopId,
      data.orderId,
      data.customerId,
      data.customerEmail,
      data.customerName,
      JSON.stringify(data.items),
      data.reason,
      data.refundAmount,
      data.refundType || 'partial',
      data.shippingCost || 0,
      data.isFreeReturn ? 1 : 0
    );
  }

  static findByShopId(shopId) {
    const stmt = db.prepare(`
      SELECT * FROM return_requests 
      WHERE shop_id = ? 
      ORDER BY created_at DESC
    `);
    return stmt.all(shopId);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM return_requests WHERE id = ?');
    const result = stmt.get(id);
    if (result && result.items) {
      result.items = JSON.parse(result.items);
    }
    return result;
  }

  static findByRequestId(requestId) {
    const stmt = db.prepare('SELECT * FROM return_requests WHERE request_id = ?');
    const result = stmt.get(requestId);
    if (result && result.items) {
      result.items = JSON.parse(result.items);
    }
    return result;
  }

  static findByCustomerId(customerId) {
    const stmt = db.prepare(`
      SELECT * FROM return_requests 
      WHERE customer_id = ? 
      ORDER BY created_at DESC
    `);
    const results = stmt.all(customerId);
    return results.map(r => {
      if (r.items) r.items = JSON.parse(r.items);
      return r;
    });
  }

  static updateStatus(id, status) {
    const stmt = db.prepare(`
      UPDATE return_requests 
      SET status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(status, id);
  }

  static updateWithTracking(id, trackingNumber, labelPath) {
    const stmt = db.prepare(`
      UPDATE return_requests 
      SET tracking_number = ?, label_path = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(trackingNumber, labelPath, id);
  }

  static markSupplierNotified(id) {
    const stmt = db.prepare(`
      UPDATE return_requests 
      SET supplier_notified = 1, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static getStatistics(shopId) {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total_returns,
        SUM(refund_amount) as total_refund_amount,
        SUM(shipping_cost) as total_shipping_cost,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_returns,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_returns,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_returns
      FROM return_requests 
      WHERE shop_id = ?
    `).get(shopId);

    const productStats = db.prepare(`
      SELECT 
        product_id,
        product_name,
        COUNT(*) as return_count,
        SUM(refund_amount) as total_refunded
      FROM return_requests, json_each(items)
      WHERE shop_id = ?
      GROUP BY product_id
      ORDER BY return_count DESC
      LIMIT 10
    `).all(shopId);

    return {
      overview: stats,
      byProduct: productStats
    };
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM return_requests WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = ReturnRequest;
