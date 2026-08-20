const db = require('./database');

class BuildLog {
  static create(storeId, step, status, message = null) {
    const stmt = db.prepare(`
      INSERT INTO build_logs (store_id, step, status, message)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(storeId, step, status, message);
    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM build_logs WHERE id = ?');
    return stmt.get(id);
  }

  static getByStoreId(storeId) {
    const stmt = db.prepare('SELECT * FROM build_logs WHERE store_id = ? ORDER BY created_at DESC');
    return stmt.all(storeId);
  }

  static getLatestByStep(storeId, step) {
    const stmt = db.prepare(`
      SELECT * FROM build_logs 
      WHERE store_id = ? AND step = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `);
    return stmt.get(storeId, step);
  }

  static deleteByStoreId(storeId) {
    const stmt = db.prepare('DELETE FROM build_logs WHERE store_id = ?');
    return stmt.run(storeId);
  }
}

module.exports = BuildLog;
