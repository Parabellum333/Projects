const db = require('../config/database');

const SubscriptionModel = {
  create: (subscriptionData) => {
    return new Promise((resolve, reject) => {
      const {
        shop_id, customer_id, product_id, variant_id,
        frequency, discount_percent, next_charge_date,
        shopify_subscription_id
      } = subscriptionData;

      db.run(
        `INSERT INTO subscriptions 
         (shop_id, customer_id, product_id, variant_id, frequency, discount_percent, 
          next_charge_date, shopify_subscription_id, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [shop_id, customer_id, product_id, variant_id, frequency, 
         discount_percent || 10, next_charge_date, shopify_subscription_id],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...subscriptionData });
        }
      );
    });
  },

  findById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM subscriptions WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  findByShopId: (shopId) => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM subscriptions WHERE shop_id = ? ORDER BY created_at DESC', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  findByCustomerId: (customerId) => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM subscriptions WHERE customer_id = ?', [customerId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  updateStatus: (id, status) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE subscriptions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  },

  updateFrequency: (id, frequency, nextChargeDate) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE subscriptions SET frequency = ?, next_charge_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [frequency, nextChargeDate, id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  },

  updateNextChargeDate: (id, nextChargeDate) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE subscriptions SET next_charge_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [nextChargeDate, id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  },

  getActiveByShop: (shopId) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM subscriptions WHERE shop_id = ? AND status = ? ORDER BY created_at DESC',
        [shopId, 'active'],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  getDueForCharging: () => {
    return new Promise((resolve, reject) => {
      const today = new Date().toISOString().split('T')[0];
      db.all(
        `SELECT * FROM subscriptions 
         WHERE status = 'active' AND next_charge_date <= ?`,
        [today],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  logAction: (subscriptionId, action, details) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO subscription_logs (subscription_id, action, details) VALUES (?, ?, ?)',
        [subscriptionId, action, JSON.stringify(details)],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  },

  getLogs: (subscriptionId) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM subscription_logs WHERE subscription_id = ? ORDER BY created_at DESC',
        [subscriptionId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  delete: (id) => {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM subscriptions WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }
};

module.exports = SubscriptionModel;
