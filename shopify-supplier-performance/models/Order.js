const db = require('../database/init');

class Order {
  static getAll(shopId, supplierId = null) {
    let query = `
      SELECT o.*, s.name as supplier_name
      FROM orders o
      JOIN suppliers s ON o.supplier_id = s.id
      WHERE o.shop_id = ?
    `;
    const params = [shopId];
    
    if (supplierId) {
      query += ' AND o.supplier_id = ?';
      params.push(supplierId);
    }
    
    query += ' ORDER BY o.order_date DESC';
    
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }

  static getById(id, shopId) {
    const stmt = db.prepare(`
      SELECT o.*, s.name as supplier_name
      FROM orders o
      JOIN suppliers s ON o.supplier_id = s.id
      WHERE o.id = ? AND o.shop_id = ?
    `);
    return stmt.get(id, shopId);
  }

  static create(shopId, supplierId, orderData) {
    const stmt = db.prepare(`
      INSERT INTO orders (
        shopify_order_id, shop_id, supplier_id, order_number,
        total_price, currency, delivery_time_days, has_problems,
        problem_description, order_date, delivery_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    return stmt.run(
      orderData.shopifyOrderId || null,
      shopId,
      supplierId,
      orderData.orderNumber || null,
      orderData.totalPrice || 0,
      orderData.currency || 'USD',
      orderData.deliveryTimeDays || null,
      orderData.hasProblems ? 1 : 0,
      orderData.problemDescription || null,
      orderData.orderDate || new Date().toISOString(),
      orderData.deliveryDate || null
    );
  }

  static update(id, shopId, orderData) {
    const stmt = db.prepare(`
      UPDATE orders 
      SET supplier_id = ?, order_number = ?, total_price = ?, currency = ?,
          delivery_time_days = ?, has_problems = ?, problem_description = ?,
          order_date = ?, delivery_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND shop_id = ?
    `);
    
    return stmt.run(
      orderData.supplierId,
      orderData.orderNumber,
      orderData.totalPrice,
      orderData.currency,
      orderData.deliveryTimeDays,
      orderData.hasProblems ? 1 : 0,
      orderData.problemDescription,
      orderData.orderDate,
      orderData.deliveryDate,
      id,
      shopId
    );
  }

  static delete(id, shopId) {
    const stmt = db.prepare('DELETE FROM orders WHERE id = ? AND shop_id = ?');
    return stmt.run(id, shopId);
  }

  static importFromShopify(shopId, shopifyOrders, supplierMapping) {
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO orders (
        shopify_order_id, shop_id, supplier_id, order_number,
        total_price, currency, delivery_time_days, has_problems,
        order_date, delivery_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    let imported = 0;
    
    shopifyOrders.forEach(order => {
      // Find supplier based on line items or tags
      let supplierId = null;
      
      // Check if order has supplier tag
      const supplierTag = order.tags?.split(',').find(t => t.includes('supplier:'));
      if (supplierTag) {
        const supplierName = supplierTag.replace('supplier:', '').trim();
        const supplier = db.prepare('SELECT id FROM suppliers WHERE name = ? AND shop_id = ?')
          .get(supplierName, shopId);
        if (supplier) {
          supplierId = supplier.id;
        }
      }
      
      // If no tag, try to match by product vendor
      if (!supplierId && order.line_items && order.line_items.length > 0) {
        const vendor = order.line_items[0].vendor;
        if (vendor) {
          const supplier = db.prepare('SELECT id FROM suppliers WHERE name LIKE ? AND shop_id = ?')
            .get(`%${vendor}%`, shopId);
          if (supplier) {
            supplierId = supplier.id;
          }
        }
      }
      
      // Use manual mapping if provided
      if (!supplierId && supplierMapping) {
        supplierId = supplierMapping[order.id];
      }
      
      if (supplierId) {
        const orderDate = new Date(order.created_at);
        const deliveryDate = order.fulfilled_at ? new Date(order.fulfilled_at) : null;
        const deliveryTimeDays = deliveryDate ? 
          Math.ceil((deliveryDate - orderDate) / (1000 * 60 * 60 * 24)) : null;
        
        insertStmt.run(
          order.id.toString(),
          shopId,
          supplierId,
          order.order_number.toString(),
          parseFloat(order.total_price) || 0,
          order.currency || 'USD',
          deliveryTimeDays,
          0, // Will be updated manually if problems exist
          orderDate.toISOString(),
          deliveryDate ? deliveryDate.toISOString() : null
        );
        imported++;
      }
    });
    
    return imported;
  }
}

module.exports = Order;
