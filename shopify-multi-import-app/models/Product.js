require('dotenv').config();
const db = require('../db/init');

class Product {
  static findById(id) {
    return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  }

  static findAllByShop(shopId, options = {}) {
    let query = 'SELECT * FROM products WHERE shop_id = ?';
    const params = [shopId];
    
    if (options.status) {
      query += ' AND status = ?';
      params.push(options.status);
    }
    
    if (options.platform) {
      query += ' AND source_platform = ?';
      params.push(options.platform);
    }
    
    query += ' ORDER BY created_at DESC';
    
    if (options.limit) {
      query += ' LIMIT ?';
      params.push(options.limit);
    }
    
    return db.prepare(query).all(...params);
  }

  static findAllWithDetails(shopId) {
    return db.prepare(`
      SELECT p.*, 
        GROUP_CONCAT(DISTINCT pi.url) as images,
        GROUP_CONCAT(DISTINCT pv.title) as variants
      FROM products p
      LEFT JOIN product_images pi ON p.id = pi.product_id
      LEFT JOIN product_variants pv ON p.id = pv.product_id
      WHERE p.shop_id = ?
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `).all(shopId);
  }

  static create(productData) {
    const result = db.prepare(`
      INSERT INTO products (
        shop_id, source_platform, source_url, title, description,
        vendor, product_type, tags, status, shopify_product_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      productData.shop_id,
      productData.source_platform,
      productData.source_url,
      productData.title,
      productData.description || null,
      productData.vendor || null,
      productData.product_type || null,
      productData.tags || null,
      productData.status || 'draft',
      productData.shopify_product_id || null
    );
    
    return result.lastInsertRowid;
  }

  static update(id, productData) {
    const fields = [];
    const values = [];
    
    for (const [key, value] of Object.entries(productData)) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
    
    values.push(id);
    
    return db.prepare(`
      UPDATE products 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(...values);
  }

  static delete(id) {
    return db.prepare('DELETE FROM products WHERE id = ?').run(id);
  }

  // Images
  static addImage(productId, imageUrl, position = 0, alt = null) {
    return db.prepare(`
      INSERT INTO product_images (product_id, url, position, alt)
      VALUES (?, ?, ?, ?)
    `).run(productId, imageUrl, position, alt);
  }

  static getImages(productId) {
    return db.prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY position')
      .all(productId);
  }

  static updateImageSelection(imageId, selected) {
    return db.prepare('UPDATE product_images SET selected = ? WHERE id = ?')
      .run(selected ? 1 : 0, imageId);
  }

  // Variants
  static addVariant(productId, variantData) {
    return db.prepare(`
      INSERT INTO product_variants (
        product_id, title, option1, option2, option3, sku, price,
        compare_at_price, inventory_quantity, weight, weight_unit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      productId,
      variantData.title,
      variantData.option1 || null,
      variantData.option2 || null,
      variantData.option3 || null,
      variantData.sku || null,
      variantData.price,
      variantData.compare_at_price || null,
      variantData.inventory_quantity || 0,
      variantData.weight || null,
      variantData.weight_unit || 'kg'
    );
  }

  static getVariants(productId) {
    return db.prepare('SELECT * FROM product_variants WHERE product_id = ?')
      .all(productId);
  }

  static updateVariantSelection(variantId, selected) {
    return db.prepare('UPDATE product_variants SET selected = ? WHERE id = ?')
      .run(selected ? 1 : 0, variantId);
  }

  // Bulk operations
  static bulkCreate(products) {
    const insert = db.prepare(`
      INSERT INTO products (
        shop_id, source_platform, source_url, title, description,
        vendor, product_type, tags, status, shopify_product_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const insertMany = db.transaction((items) => {
      for (const item of items) {
        insert.run(
          item.shop_id,
          item.source_platform,
          item.source_url,
          item.title,
          item.description || null,
          item.vendor || null,
          item.product_type || null,
          item.tags || null,
          item.status || 'draft',
          item.shopify_product_id || null
        );
      }
    });
    
    insertMany(products);
  }
}

module.exports = Product;
