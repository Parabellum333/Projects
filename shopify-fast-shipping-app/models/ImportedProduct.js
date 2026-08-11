const db = require('../config/database');

class ImportedProduct {
  static create(userId, productData, callback) {
    const sql = `INSERT INTO imported_products 
      (user_id, product_name, supplier_name, shopify_product_id, price, shipping_time, warehouse_location) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      userId,
      productData.productName,
      productData.supplierName,
      productData.shopifyProductId || null,
      productData.price || null,
      productData.shippingTime || null,
      productData.warehouseLocation || null
    ], function(err) {
      if (err) return callback(err);
      callback(null, { id: this.lastID, user_id: userId, ...productData });
    });
  }

  static findByUser(userId, callback) {
    const sql = `SELECT * FROM imported_products WHERE user_id = ? ORDER BY created_at DESC`;
    db.all(sql, [userId], callback);
  }

  static delete(id, userId, callback) {
    const sql = `DELETE FROM imported_products WHERE id = ? AND user_id = ?`;
    db.run(sql, [id, userId], callback);
  }

  static updateShopifyId(id, userId, shopifyProductId, callback) {
    const sql = `UPDATE imported_products SET shopify_product_id = ? WHERE id = ? AND user_id = ?`;
    db.run(sql, [shopifyProductId, id, userId], callback);
  }
}

module.exports = ImportedProduct;
