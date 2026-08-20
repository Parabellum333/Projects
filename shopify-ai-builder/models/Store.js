const db = require('./database');

class Store {
  static create(shopifyStoreName, niche, ownerEmail = null) {
    const stmt = db.prepare(`
      INSERT INTO stores (shopify_store_name, niche, owner_email, status, progress)
      VALUES (?, ?, ?, 'pending', 0)
    `);
    const result = stmt.run(shopifyStoreName, niche, ownerEmail);
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM stores WHERE id = ?');
    return stmt.get(id);
  }

  static getByShopifyName(shopifyStoreName) {
    const stmt = db.prepare('SELECT * FROM stores WHERE shopify_store_name = ?');
    return stmt.get(shopifyStoreName);
  }

  static updateAccessToken(id, accessToken, shopifyDomain) {
    const stmt = db.prepare(`
      UPDATE stores 
      SET access_token = ?, shopify_domain = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(accessToken, shopifyDomain, id);
    return this.getById(id);
  }

  static updateStoreInfo(id, storeName, slogan, description, themeId) {
    const stmt = db.prepare(`
      UPDATE stores 
      SET store_name = ?, store_slogan = ?, store_description = ?, theme_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(storeName, slogan, description, themeId, id);
    return this.getById(id);
  }

  static updateProgress(id, progress, status) {
    const stmt = db.prepare(`
      UPDATE stores 
      SET progress = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(progress, status, id);
    return this.getById(id);
  }

  static getAll() {
    const stmt = db.prepare('SELECT * FROM stores ORDER BY created_at DESC');
    return stmt.all();
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM stores WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = Store;
