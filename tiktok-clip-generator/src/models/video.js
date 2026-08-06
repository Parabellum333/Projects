const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('./database');

class VideoModel {
  static create(videoData) {
    const db = getDatabase();
    const id = uuidv4();
    
    const stmt = db.prepare(`
      INSERT INTO videos (id, title, description, source_url, source_type, file_path, duration, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      videoData.title,
      videoData.description,
      videoData.source_url,
      videoData.source_type,
      videoData.file_path,
      videoData.duration,
      videoData.status || 'processing'
    );
    
    return this.findById(id);
  }

  static findById(id) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM videos WHERE id = ?');
    return stmt.get(id);
  }

  static findAll() {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM videos ORDER BY created_at DESC');
    return stmt.all();
  }

  static updateStatus(id, status) {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE videos 
      SET status = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(status, id);
  }

  static update(id, updates) {
    const db = getDatabase();
    const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    
    const stmt = db.prepare(`
      UPDATE videos 
      SET ${fields}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    
    return stmt.run(...values, id);
  }

  static delete(id) {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM videos WHERE id = ?');
    return stmt.run(id);
  }

  static findByStatus(status) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM videos WHERE status = ? ORDER BY created_at DESC');
    return stmt.all(status);
  }
}

module.exports = VideoModel;
