const db = require('./database');

class Shop {
  static findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM shops WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static findByDomain(shopDomain) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM shops WHERE shop_domain = ?', [shopDomain], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static upsert(shopDomain, accessToken) {
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO shops (shop_domain, access_token, updated_at) 
         VALUES (?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(shop_domain) DO UPDATE SET 
         access_token = excluded.access_token,
         updated_at = CURRENT_TIMESTAMP`,
        [shopDomain, accessToken],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static getAll() {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM shops ORDER BY created_at DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  static delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM shops WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }
}

module.exports = Shop;
