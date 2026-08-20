const db = require('../config/database');

const CustomerModel = {
  create: (customerData) => {
    return new Promise((resolve, reject) => {
      const { shop_id, shopify_customer_id, email, first_name, last_name } = customerData;
      db.run(
        `INSERT OR REPLACE INTO customers 
         (shop_id, shopify_customer_id, email, first_name, last_name)
         VALUES (?, ?, ?, ?, ?)`,
        [shop_id, shopify_customer_id, email, first_name, last_name],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...customerData });
        }
      );
    });
  },

  findByShopifyId: (shopifyCustomerId) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM customers WHERE shopify_customer_id = ?', [shopifyCustomerId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  findByShopId: (shopId) => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM customers WHERE shop_id = ?', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  update: (shopifyCustomerId, updateData) => {
    return new Promise((resolve, reject) => {
      const { email, first_name, last_name } = updateData;
      db.run(
        'UPDATE customers SET email = ?, first_name = ?, last_name = ? WHERE shopify_customer_id = ?',
        [email, first_name, last_name, shopifyCustomerId],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }
};

module.exports = CustomerModel;
