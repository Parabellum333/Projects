const db = require('../config/database');

const ShopModel = {
  findByDomain: (domain) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM shops WHERE shop_domain = ?', [domain], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  findById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM shops WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  save: (shopData) => {
    return new Promise((resolve, reject) => {
      const { shop_domain, access_token, scope } = shopData;
      db.run(
        `INSERT OR REPLACE INTO shops (shop_domain, access_token, scope, updated_at) 
         VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
        [shop_domain, access_token, scope],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...shopData });
        }
      );
    });
  },

  updateAccessToken: (shopDomain, accessToken) => {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE shops SET access_token = ?, updated_at = CURRENT_TIMESTAMP WHERE shop_domain = ?',
        [accessToken, shopDomain],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  },

  getAllActive: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM shops WHERE is_active = 1', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

module.exports = ShopModel;
