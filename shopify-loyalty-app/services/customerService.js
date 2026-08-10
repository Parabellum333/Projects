require('dotenv').config();
const db = require('./init');

class CustomerService {
  static createCustomer(shopId, shopifyCustomerId, email, firstName = null, lastName = null) {
    const stmt = db.prepare(`
      INSERT INTO customers (shop_id, shopify_customer_id, email, first_name, last_name)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(shopify_customer_id, shop_id) DO UPDATE SET
        email = excluded.email,
        first_name = excluded.first_name,
        last_name = excluded.last_name,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    return stmt.run(shopId, shopifyCustomerId, email.toLowerCase(), firstName, lastName);
  }

  static getCustomerByShopifyId(shopId, shopifyCustomerId) {
    const stmt = db.prepare('SELECT * FROM customers WHERE shop_id = ? AND shopify_customer_id = ?');
    return stmt.get(shopId, shopifyCustomerId);
  }

  static getCustomerById(id) {
    const stmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    return stmt.get(id);
  }

  static getCustomerByEmail(shopId, email) {
    const stmt = db.prepare('SELECT * FROM customers WHERE shop_id = ? AND email = ?');
    return stmt.get(shopId, email.toLowerCase());
  }

  static getAllCustomers(shopId, limit = 50, offset = 0) {
    const stmt = db.prepare(`
      SELECT c.*, 
             COUNT(pt.id) as transaction_count,
             SUM(CASE WHEN pt.type = 'earn' THEN pt.points ELSE 0 END) as earned_points,
             SUM(CASE WHEN pt.type = 'redeem' THEN pt.points ELSE 0 END) as redeemed_points
      FROM customers c
      LEFT JOIN points_transactions pt ON c.id = pt.customer_id
      WHERE c.shop_id = ?
      GROUP BY c.id
      ORDER BY c.total_points DESC
      LIMIT ? OFFSET ?
    `);
    return stmt.all(shopId, limit, offset);
  }

  static getTotalCustomersCount(shopId) {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM customers WHERE shop_id = ?');
    return stmt.get(shopId).count;
  }

  static updateCustomerPoints(customerId, pointsChange) {
    const customer = this.getCustomerById(customerId);
    if (!customer) return null;

    const newTotalPoints = Math.max(0, customer.total_points + pointsChange);
    const newLifetimePoints = customer.lifetime_points + Math.max(0, pointsChange);
    
    // Update tier based on lifetime points
    const newTier = this.calculateTier(newLifetimePoints);

    const stmt = db.prepare(`
      UPDATE customers 
      SET total_points = ?, lifetime_points = ?, tier = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(newTotalPoints, newLifetimePoints, newTier, customerId);
    
    return this.getCustomerById(customerId);
  }

  static calculateTier(lifetimePoints) {
    if (lifetimePoints >= 10000) return 'platinum';
    if (lifetimePoints >= 5000) return 'gold';
    if (lifetimePoints >= 1000) return 'silver';
    return 'bronze';
  }

  static addPointsTransaction(customerId, shopId, points, type, source, description = null, orderId = null, metadata = null) {
    const stmt = db.prepare(`
      INSERT INTO points_transactions (customer_id, shop_id, points, type, source, description, order_id, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(customerId, shopId, points, type, source, description, orderId, metadata ? JSON.stringify(metadata) : null);
    
    // Update customer points
    if (type === 'earn') {
      this.updateCustomerPoints(customerId, points);
    } else if (type === 'redeem') {
      this.updateCustomerPoints(customerId, -points);
    }
    
    return result;
  }

  static getPointsHistory(customerId, limit = 20) {
    const stmt = db.prepare(`
      SELECT * FROM points_transactions 
      WHERE customer_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `);
    return stmt.all(customerId, limit);
  }

  static searchCustomers(shopId, searchTerm) {
    const stmt = db.prepare(`
      SELECT * FROM customers 
      WHERE shop_id = ? 
        AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)
      ORDER BY total_points DESC
      LIMIT 50
    `);
    const pattern = `%${searchTerm}%`;
    return stmt.all(shopId, pattern, pattern, pattern);
  }

  static setCustomerBirthday(customerId, birthday) {
    const stmt = db.prepare(`
      UPDATE customers SET birthday = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    return stmt.run(birthday, customerId);
  }

  static setReferrer(customerId, referrerId) {
    const stmt = db.prepare(`
      UPDATE customers SET referred_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    return stmt.run(referrerId, customerId);
  }

  static getTopCustomers(shopId, limit = 10) {
    const stmt = db.prepare(`
      SELECT * FROM customers 
      WHERE shop_id = ?
      ORDER BY total_points DESC
      LIMIT ?
    `);
    return stmt.all(shopId, limit);
  }

  static deleteCustomer(shopId, shopifyCustomerId) {
    const stmt = db.prepare('DELETE FROM customers WHERE shop_id = ? AND shopify_customer_id = ?');
    return stmt.run(shopId, shopifyCustomerId);
  }
}

module.exports = CustomerService;
