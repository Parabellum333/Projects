const db = require('../config/database');

class FavoriteSupplier {
  static create(userId, supplierData, callback) {
    const sql = `INSERT INTO favorite_suppliers 
      (user_id, supplier_name, supplier_url, warehouse_location, trust_score, notes) 
      VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      userId,
      supplierData.name,
      supplierData.url || null,
      supplierData.warehouseLocation || null,
      supplierData.trustScore || null,
      supplierData.notes || null
    ], function(err) {
      if (err) return callback(err);
      callback(null, { id: this.lastID, user_id: userId, ...supplierData });
    });
  }

  static findByUser(userId, callback) {
    const sql = `SELECT * FROM favorite_suppliers WHERE user_id = ? ORDER BY created_at DESC`;
    db.all(sql, [userId], callback);
  }

  static delete(id, userId, callback) {
    const sql = `DELETE FROM favorite_suppliers WHERE id = ? AND user_id = ?`;
    db.run(sql, [id, userId], callback);
  }

  static update(id, userId, updates, callback) {
    const fields = [];
    const values = [];
    
    if (updates.supplier_name) {
      fields.push('supplier_name = ?');
      values.push(updates.supplier_name);
    }
    if (updates.supplier_url !== undefined) {
      fields.push('supplier_url = ?');
      values.push(updates.supplier_url);
    }
    if (updates.warehouse_location !== undefined) {
      fields.push('warehouse_location = ?');
      values.push(updates.warehouse_location);
    }
    if (updates.trust_score !== undefined) {
      fields.push('trust_score = ?');
      values.push(updates.trust_score);
    }
    if (updates.notes !== undefined) {
      fields.push('notes = ?');
      values.push(updates.notes);
    }
    
    if (fields.length === 0) return callback(new Error('No fields to update'));
    
    values.push(id, userId);
    const sql = `UPDATE favorite_suppliers SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`;
    
    db.run(sql, values, callback);
  }
}

module.exports = FavoriteSupplier;
