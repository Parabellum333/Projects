const db = require('./database');

class Cart {
  static create(shopId, cartData) {
    return new Promise((resolve, reject) => {
      const {
        id: cartId,
        email,
        phone,
        customer,
        line_items,
        total_price,
        currency,
        recovery_url
      } = cartData;

      const customerName = customer ? `${customer.first_name || ''} ${customer.last_name || ''}`.trim() : '';
      const customerPhone = phone || (customer && customer.phone);
      const cartJson = JSON.stringify(cartData);

      db.run(
        `INSERT INTO carts (shop_id, cart_id, customer_email, customer_phone, customer_name, cart_data, total_price, currency, recovery_url, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'abandoned', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT(shop_id, cart_id) DO UPDATE SET
         customer_email = excluded.customer_email,
         customer_phone = excluded.customer_phone,
         customer_name = excluded.customer_name,
         cart_data = excluded.cart_data,
         total_price = excluded.total_price,
         currency = excluded.currency,
         recovery_url = excluded.recovery_url,
         updated_at = CURRENT_TIMESTAMP,
         status = CASE WHEN excluded.status = 'recovered' THEN 'recovered' ELSE 'abandoned' END`,
        [shopId, cartId, email, customerPhone, customerName, cartJson, parseFloat(total_price) || 0, currency, recovery_url],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM carts WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else {
          if (row) {
            try {
              row.cart_data = JSON.parse(row.cart_data);
            } catch (e) {}
          }
          resolve(row);
        }
      });
    });
  }

  static findByShopId(shopId, options = {}) {
    return new Promise((resolve, reject) => {
      const { status, limit = 100, offset = 0 } = options;
      let query = 'SELECT * FROM carts WHERE shop_id = ?';
      const params = [shopId];

      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else {
          rows.forEach(row => {
            try {
              row.cart_data = JSON.parse(row.cart_data);
            } catch (e) {}
          });
          resolve(rows);
        }
      });
    });
  }

  static findAbandonedCartsForEmail(delayHours) {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT c.* 
        FROM carts c
        LEFT JOIN emails_sent es ON c.id = es.cart_id AND es.template_type = ?
        WHERE c.status = 'abandoned'
        AND es.id IS NULL
        AND datetime(c.created_at) <= datetime('now', '-' || ? || ' hours')
        AND c.customer_email IS NOT NULL
        AND c.customer_email != ''
      `;
      
      db.all(query, [delayHours, delayHours], (err, rows) => {
        if (err) reject(err);
        else {
          rows.forEach(row => {
            try {
              row.cart_data = JSON.parse(row.cart_data);
            } catch (e) {}
          });
          resolve(rows);
        }
      });
    });
  }

  static markAsRecovered(id) {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE carts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['recovered', id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }

  static updateStatus(id, status) {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE carts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }

  static getStats(shopId) {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          COUNT(*) as total_carts,
          SUM(CASE WHEN status = 'recovered' THEN 1 ELSE 0 END) as recovered_carts,
          SUM(CASE WHEN status = 'recovered' THEN total_price ELSE 0 END) as recovered_value,
          SUM(total_price) as total_potential_value,
          AVG(CASE WHEN status = 'recovered' THEN total_price ELSE 0 END) as avg_recovery_value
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
