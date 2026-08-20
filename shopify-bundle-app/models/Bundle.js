const db = require('../database/init');

class Bundle {
  static findAllByShopId(shopId, options = {}) {
    let query = 'SELECT * FROM bundles WHERE shop_id = ?';
    const params = [shopId];
    
    if (options.type) {
      query += ' AND type = ?';
      params.push(options.type);
    }
    
    if (options.isActive !== undefined) {
      query += ' AND is_active = ?';
      params.push(options.isActive ? 1 : 0);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }

  static findById(id) {
    const stmt = db.prepare('SELECT * FROM bundles WHERE id = ?');
    return stmt.get(id);
  }

  static findByIdWithItems(id) {
    const bundle = this.findById(id);
    if (!bundle) return null;
    
    const itemsStmt = db.prepare('SELECT * FROM bundle_items WHERE bundle_id = ? ORDER BY position');
    const items = itemsStmt.all(id);
    
    return { ...bundle, items };
  }

  static create(bundleData) {
    const stmt = db.prepare(`
      INSERT INTO bundles (shop_id, name, type, title, description, discount_type, discount_value, min_quantity, max_quantity, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      bundleData.shopId,
      bundleData.name,
      bundleData.type,
      bundleData.title || null,
      bundleData.description || null,
      bundleData.discountType || null,
      bundleData.discountValue || 0,
      bundleData.minQuantity || 2,
      bundleData.maxQuantity || null,
      bundleData.isActive !== undefined ? (bundleData.isActive ? 1 : 0) : 1
    );
    
    return this.findById(result.lastInsertRowid);
  }

  static update(id, bundleData) {
    const fields = [];
    const values = [];
    
    if (bundleData.name !== undefined) {
      fields.push('name = ?');
      values.push(bundleData.name);
    }
    if (bundleData.type !== undefined) {
      fields.push('type = ?');
      values.push(bundleData.type);
    }
    if (bundleData.title !== undefined) {
      fields.push('title = ?');
      values.push(bundleData.title);
    }
    if (bundleData.description !== undefined) {
      fields.push('description = ?');
      values.push(bundleData.description);
    }
    if (bundleData.discountType !== undefined) {
      fields.push('discount_type = ?');
      values.push(bundleData.discountType);
    }
    if (bundleData.discountValue !== undefined) {
      fields.push('discount_value = ?');
      values.push(bundleData.discountValue);
    }
    if (bundleData.minQuantity !== undefined) {
      fields.push('min_quantity = ?');
      values.push(bundleData.minQuantity);
    }
    if (bundleData.maxQuantity !== undefined) {
      fields.push('max_quantity = ?');
      values.push(bundleData.maxQuantity);
    }
    if (bundleData.isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(bundleData.isActive ? 1 : 0);
    }
    
    if (fields.length === 0) return this.findById(id);
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const stmt = db.prepare(`UPDATE bundles SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    
    return this.findById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM bundles WHERE id = ?');
    return stmt.run(id);
  }

  static addItem(bundleId, itemData) {
    const stmt = db.prepare(`
      INSERT INTO bundle_items (bundle_id, product_id, variant_id, quantity, is_required, position)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      bundleId,
      itemData.productId,
      itemData.variantId || null,
      itemData.quantity || 1,
      itemData.isRequired !== undefined ? (itemData.isRequired ? 1 : 0) : 1,
      itemData.position || 0
    );
    
    return result.lastInsertRowid;
  }

  static updateItem(itemId, itemData) {
    const fields = [];
    const values = [];
    
    if (itemData.productId !== undefined) {
      fields.push('product_id = ?');
      values.push(itemData.productId);
    }
    if (itemData.variantId !== undefined) {
      fields.push('variant_id = ?');
      values.push(itemData.variantId);
    }
    if (itemData.quantity !== undefined) {
      fields.push('quantity = ?');
      values.push(itemData.quantity);
    }
    if (itemData.isRequired !== undefined) {
      fields.push('is_required = ?');
      values.push(itemData.isRequired ? 1 : 0);
    }
    if (itemData.position !== undefined) {
      fields.push('position = ?');
      values.push(itemData.position);
    }
    
    if (fields.length === 0) return true;
    
    values.push(itemId);
    
    const stmt = db.prepare(`UPDATE bundle_items SET ${fields.join(', ')} WHERE id = ?`);
    return stmt.run(...values);
  }

  static deleteItem(itemId) {
    const stmt = db.prepare('DELETE FROM bundle_items WHERE id = ?');
    return stmt.run(itemId);
  }

  static getItemsByBundleId(bundleId) {
    const stmt = db.prepare('SELECT * FROM bundle_items WHERE bundle_id = ? ORDER BY position');
    return stmt.all(bundleId);
  }

  static findActiveBundlesForProduct(shopId, productId) {
    const stmt = db.prepare(`
      SELECT DISTINCT b.* 
      FROM bundles b
      INNER JOIN bundle_items bi ON b.id = bi.bundle_id
      WHERE b.shop_id = ? AND b.is_active = 1 AND bi.product_id = ?
      ORDER BY b.created_at DESC
    `);
    return stmt.all(shopId, productId);
  }
}

module.exports = Bundle;
