const db = require('./database');

class Product {
  static create(storeId, productData) {
    const stmt = db.prepare(`
      INSERT INTO products (
        store_id, title, description, vendor, product_type, tags,
        price, compare_price, sku, inventory_quantity, image_url,
        seo_title, seo_description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      storeId,
      productData.title,
      productData.description || null,
      productData.vendor || 'AI Generated',
      productData.productType || null,
      productData.tags || null,
      productData.price || 0,
      productData.comparePrice || null,
      productData.sku || null,
      productData.inventoryQuantity || 0,
      productData.imageUrl || null,
      productData.seoTitle || null,
      productData.seoDescription || null,
      productData.status || 'pending'
    );
    
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
    return stmt.get(id);
  }

  static getByStoreId(storeId) {
    const stmt = db.prepare('SELECT * FROM products WHERE store_id = ? ORDER BY created_at DESC');
    return stmt.all(storeId);
  }

  static update(id, productData) {
    const stmt = db.prepare(`
      UPDATE products 
      SET title = ?, description = ?, vendor = ?, product_type = ?, tags = ?,
          price = ?, compare_price = ?, sku = ?, inventory_quantity = ?, image_url = ?,
          seo_title = ?, seo_description = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(
      productData.title,
      productData.description,
      productData.vendor,
      productData.productType,
      productData.tags,
      productData.price,
      productData.comparePrice,
      productData.sku,
      productData.inventoryQuantity,
      productData.imageUrl,
      productData.seoTitle,
      productData.seoDescription,
      id
    );
    
    return this.getById(id);
  }

  static updateShopifyStatus(id, shopifyProductId, syncStatus) {
    const stmt = db.prepare(`
      UPDATE products 
      SET shopify_product_id = ?, shopify_sync_status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(shopifyProductId, syncStatus, id);
    return this.getById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM products WHERE id = ?');
    return stmt.run(id);
  }

  static deleteByStoreId(storeId) {
    const stmt = db.prepare('DELETE FROM products WHERE store_id = ?');
    return stmt.run(storeId);
  }

  static getCountByStore(storeId) {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM products WHERE store_id = ?');
    const result = stmt.get(storeId);
    return result.count;
  }
}

module.exports = Product;
