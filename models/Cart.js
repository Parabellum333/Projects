const db = require('../config/database');

class Cart {
  static async create(cartData) {
    return new Promise((resolve, reject) => {
      const {
        shop_id, cart_id, customer_email, customer_name, customer_phone,
        items, total_price, currency, recovery_url
      } = cartData;

      db.run(
        `INSERT INTO carts (shop_id, cart_id, customer_email, customer_name, customer_phone, 
         items, total_price, currency, recovery_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [shop_id, cart_id, customer_email, customer_name, customer_phone, 
         JSON.stringify(items), total_price, currency, recovery_url],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static async findByCartId(cartId) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM carts WHERE cart_id = ?', [cartId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static async update(cartId, updates) {
    return new Promise((resolve, reject) => {
      const fields = [];
      const values = [];

      for (const [key, value] of Object.entries(updates)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }

      fields.push('updated_at = CURRENT_TIMESTAMP');
      values.push(cartId);

      const query = `UPDATE carts SET ${fields.join(', ')} WHERE cart_id = ?`;

      db.run(query, values, function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  static async getAbandonedCarts(shopId, hours = 1) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM carts 
         WHERE shop_id = ? 
         AND status = 'abandoned' 
         AND recovered = 0 
         AND created_at < datetime('now', '-? hours')
         ORDER BY created_at ASC`,
        [shopId, hours],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  static async getCartsForEmail1(shopId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM carts 
         WHERE shop_id = ? 
         AND status = 'abandoned' 
         AND recovered = 0 
         AND email_1_sent = 0
         AND created_at <= datetime('now', '-1 hours')
         ORDER BY created_at ASC`,
        [shopId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  static async getCartsForEmail2(shopId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM carts 
         WHERE shop_id = ? 
         AND status = 'abandoned' 
         AND recovered = 0 
         AND email_1_sent = 1
         AND email_2_sent = 0
         AND created_at <= datetime('now', '-24 hours')
         ORDER BY created_at ASC`,
        [shopId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  static async getCartsForEmail3(shopId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM carts 
         WHERE shop_id = ? 
         AND status = 'abandoned' 
         AND recovered = 0 
         AND email_2_sent = 1
         AND email_3_sent = 0
         AND created_at <= datetime('now', '-72 hours')
         ORDER BY created_at ASC`,
        [shopId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  static async getCartsForSMS(shopId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM carts 
         WHERE shop_id = ? 
         AND status = 'abandoned' 
         AND recovered = 0 
         AND sms_sent = 0
         AND customer_phone IS NOT NULL
         AND created_at <= datetime('now', '-2 hours')
         ORDER BY created_at ASC`,
        [shopId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  static async getAllCarts(shopId) {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM carts WHERE shop_id = ? ORDER BY created_at DESC', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  static async markAsRecovered(cartId) {
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE carts SET recovered = 1, recovered_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
         WHERE cart_id = ?`,
        [cartId],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }

  static async getStats(shopId) {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          COUNT(*) as total_carts,
          SUM(CASE WHEN recovered = 1 THEN 1 ELSE 0 END) as recovered_carts,
          SUM(CASE WHEN recovered = 1 THEN total_price ELSE 0 END) as recovered_value,
          SUM(total_price) as total_value
        FROM carts 
        WHERE shop_id = ?
      `;

      db.get(query, [shopId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }
}

module.exports = Cart;
