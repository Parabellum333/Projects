const db = require('../config/database');

const SubscriptionProductModel = {
  create: (productData) => {
    return new Promise((resolve, reject) => {
      const { shop_id, product_id, variant_id, discount_percent, frequencies } = productData;
      db.run(
        `INSERT OR REPLACE INTO subscription_products 
         (shop_id, product_id, variant_id, is_enabled, discount_percent, frequencies, updated_at)
         VALUES (?, ?, ?, 1, ?, ?, CURRENT_TIMESTAMP)`,
        [shop_id, product_id, variant_id, discount_percent || 10, frequencies || 'weekly,bimonthly,monthly'],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...productData });
        }
      );
    });
  },

  findByProductId: (productId) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM subscription_products WHERE product_id = ?', [productId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  findByShopId: (shopId) => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM subscription_products WHERE shop_id = ?', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  updateEnabled: (productId, isEnabled) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE subscription_products SET is_enabled = ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?',
        [isEnabled ? 1 : 0, productId],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  },

  updateDiscount: (productId, discountPercent) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE subscription_products SET discount_percent = ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?',
        [discountPercent, productId],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  },

  delete: (productId) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM subscription_products WHERE product_id = ?', [productId], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }
};

module.exports = SubscriptionProductModel;
