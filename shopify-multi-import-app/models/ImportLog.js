require('dotenv').config();
const db = require('../db/init');

class ImportLog {
  static create(logData) {
    return db.prepare(`
      INSERT INTO import_logs (shop_id, product_id, action, status, message, shopify_product_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      logData.shop_id,
      logData.product_id || null,
      logData.action,
      logData.status,
      logData.message || null,
      logData.shopify_product_id || null
    );
  }

  static findAllByShop(shopId, options = {}) {
    let query = 'SELECT * FROM import_logs WHERE shop_id = ?';
    const params = [shopId];
    
    if (options.status) {
      query += ' AND status = ?';
      params.push(options.status);
    }
    
    if (options.action) {
      query += ' AND action = ?';
      params.push(options.action);
    }
    
    query += ' ORDER BY created_at DESC';
    
    if (options.limit) {
      query += ' LIMIT ?';
      params.push(options.limit);
    }
    
    return db.prepare(query).all(...params);
  }

  static getRecentLogs(shopId, limit = 50) {
    return db.prepare(`
      SELECT il.*, p.title as product_title, p.source_platform
      FROM import_logs il
      LEFT JOIN products p ON il.product_id = p.id
      WHERE il.shop_id = ?
      ORDER BY il.created_at DESC
      LIMIT ?
    `).all(shopId, limit);
  }
}

module.exports = ImportLog;
