const db = require('./database');

class Order {
  static create(orderData) {
    const stmt = db.prepare(`
      INSERT INTO orders (
        platform_order_id, platform, shopify_order_id, customer_name, 
        customer_email, total_amount, currency, status, fulfillment_status,
        tracking_number, tracking_company, tracking_url, items_json, 
        shipping_address_json, created_at_platform
      ) VALUES (
        @platformOrderId, @platform, @shopifyOrderId, @customerName,
        @customerEmail, @totalAmount, @currency, @status, @fulfillmentStatus,
        @trackingNumber, @trackingCompany, @trackingUrl, @itemsJson,
        @shippingAddressJson, @createdAtPlatform
      ) ON CONFLICT(platform, platform_order_id) DO UPDATE SET
        shopify_order_id = @shopifyOrderId,
        status = @status,
        fulfillment_status = @fulfillmentStatus,
        tracking_number = @trackingNumber,
        tracking_company = @trackingCompany,
        tracking_url = @trackingUrl,
        updated_at = CURRENT_TIMESTAMP
    `);

    const result = stmt.run(orderData);
    
    // Insert order items
    if (orderData.items && orderData.items.length > 0) {
      const itemStmt = db.prepare(`
        INSERT INTO order_items (order_id, sku, product_name, quantity, price, platform_product_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const insertMany = db.transaction((orderId, items) => {
        for (const item of items) {
          itemStmt.run(orderId, item.sku, item.product_name, item.quantity, item.price, item.platform_product_id);
        }
      });
      
      insertMany(result.lastInsertRowid, orderData.items);
    }
    
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM orders WHERE id = ?');
    return stmt.get(id);
  }

  static getByPlatformAndId(platform, platformOrderId) {
    const stmt = db.prepare('SELECT * FROM orders WHERE platform = ? AND platform_order_id = ?');
    return stmt.get(platform, platformOrderId);
  }

  static getAll(filters = {}) {
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];

    if (filters.platform) {
      query += ' AND platform = ?';
      params.push(filters.platform);
    }

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.fulfillmentStatus) {
      query += ' AND fulfillment_status = ?';
      params.push(filters.fulfillmentStatus);
    }

    if (filters.startDate) {
      query += ' AND created_at_platform >= ?';
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ' AND created_at_platform <= ?';
      params.push(filters.endDate);
    }

    query += ' ORDER BY created_at_platform DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    const stmt = db.prepare(query);
    return stmt.all(...params);
  }

  static updateStatus(id, statusData) {
    const stmt = db.prepare(`
      UPDATE orders 
      SET status = COALESCE(?, status),
          fulfillment_status = COALESCE(?, fulfillment_status),
          tracking_number = COALESCE(?, tracking_number),
          tracking_company = COALESCE(?, tracking_company),
          tracking_url = COALESCE(?, tracking_url),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    return stmt.run(
      statusData.status,
      statusData.fulfillmentStatus,
      statusData.trackingNumber,
      statusData.trackingCompany,
      statusData.trackingUrl,
      id
    );
  }

  static linkShopifyOrder(platform, platformOrderId, shopifyOrderId) {
    const stmt = db.prepare(`
      UPDATE orders 
      SET shopify_order_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE platform = ? AND platform_order_id = ?
    `);
    return stmt.run(shopifyOrderId, platform, platformOrderId);
  }

  static getWithItems(id) {
    const order = this.getById(id);
    if (!order) return null;

    const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
    order.items = itemsStmt.all(id);

    return order;
  }

  static getCountByPlatform() {
    const stmt = db.prepare(`
      SELECT platform, COUNT(*) as count 
      FROM orders 
      GROUP BY platform
    `);
    return stmt.all();
  }

  static getRevenueByPlatform(startDate, endDate) {
    const stmt = db.prepare(`
      SELECT platform, 
             SUM(total_amount) as total_revenue,
             COUNT(*) as order_count
      FROM orders
      WHERE created_at_platform BETWEEN ? AND ?
      GROUP BY platform
    `);
    return stmt.all(startDate, endDate);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM orders WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = Order;
