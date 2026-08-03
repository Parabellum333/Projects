const db = require('./database');

class Review {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO reviews (shop_id, product_id, order_id, customer_email, customer_name, rating, title, body, photos, videos, verified_purchase, loyalty_points_awarded)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      data.shop_id,
      data.product_id,
      data.order_id || null,
      data.customer_email,
      data.customer_name || null,
      data.rating,
      data.title || null,
      data.body || null,
      data.photos ? JSON.stringify(data.photos) : null,
      data.videos ? JSON.stringify(data.videos) : null,
      data.verified_purchase || 0,
      data.loyalty_points_awarded || 0
    );
    
    return this.findById(result.lastInsertRowid);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM reviews WHERE id = ?');
    return stmt.get(id);
  }

  static findByShopAndProduct(shopId, productId, status = 'approved') {
    let query = 'SELECT * FROM reviews WHERE shop_id = ? AND product_id = ?';
    const params = [shopId, productId];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }

  static findByShop(shopId, status = null) {
    let query = 'SELECT * FROM reviews WHERE shop_id = ?';
    const params = [shopId];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }

  static updateStatus(id, status) {
    const stmt = db.prepare(`
      UPDATE reviews 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(status, id);
  }

  static approve(id) {
    return this.updateStatus(id, 'approved');
  }

  static reject(id) {
    return this.updateStatus(id, 'rejected');
  }

  static getStats(shopId) {
    const totalStmt = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ?');
    const approvedStmt = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ? AND status = ?');
    const pendingStmt = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ? AND status = ?');
    const avgRatingStmt = db.prepare('SELECT AVG(rating) as avg_rating FROM reviews WHERE shop_id = ? AND status = ?');

    const total = totalStmt.get(shopId);
    const approved = approvedStmt.get(shopId, 'approved');
    const pending = pendingStmt.get(shopId, 'pending');
    const avgRating = avgRatingStmt.get(shopId, 'approved');

    return {
      total: total.count,
      approved: approved.count,
      pending: pending.count,
      averageRating: avgRating.avg_rating ? parseFloat(avgRating.avg_rating).toFixed(1) : 0
    };
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM reviews WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = Review;
