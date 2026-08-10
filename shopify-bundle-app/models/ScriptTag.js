const db = require('../database/init');

class ScriptTag {
  static findByShopId(shopId) {
    const stmt = db.prepare('SELECT * FROM script_tags WHERE shop_id = ?');
    return stmt.all(shopId);
  }

  static create(shopId, scriptTagData) {
    const stmt = db.prepare(`
      INSERT INTO script_tags (shop_id, script_tag_id, src, event)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      shopId,
      scriptTagData.scriptTagId || null,
      scriptTagData.src,
      scriptTagData.event || 'onload'
    );
    
    return result.lastInsertRowid;
  }

  static updateByShopId(shopId, scriptTagId, data) {
    const fields = [];
    const values = [];
    
    if (data.src !== undefined) {
      fields.push('src = ?');
      values.push(data.src);
    }
    if (data.event !== undefined) {
      fields.push('event = ?');
      values.push(data.event);
    }
    
    if (fields.length === 0) return true;
    
    values.push(shopId, scriptTagId);
    
    const stmt = db.prepare(`UPDATE script_tags SET ${fields.join(', ')} WHERE shop_id = ? AND script_tag_id = ?`);
    return stmt.run(...values);
  }

  static deleteByShopId(shopId, scriptTagId) {
    const stmt = db.prepare('DELETE FROM script_tags WHERE shop_id = ? AND script_tag_id = ?');
    return stmt.run(shopId, scriptTagId);
  }

  static deleteAllByShopId(shopId) {
    const stmt = db.prepare('DELETE FROM script_tags WHERE shop_id = ?');
    return stmt.run(shopId);
  }

  static exists(shopId, scriptTagId) {
    const stmt = db.prepare('SELECT 1 FROM script_tags WHERE shop_id = ? AND script_tag_id = ?');
    return !!stmt.get(shopId, scriptTagId);
  }
}

module.exports = ScriptTag;
