const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('./database');

class ClipModel {
  static create(clipData) {
    const db = getDatabase();
    const id = uuidv4();
    
    const stmt = db.prepare(`
      INSERT INTO clips (
        id, video_id, start_time, end_time, duration, title, description,
        transcription, captions_json, file_path, thumbnail_path,
        music_track, effects_applied, status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      clipData.video_id,
      clipData.start_time,
      clipData.end_time,
      clipData.duration,
      clipData.title,
      clipData.description,
      clipData.transcription,
      clipData.captions_json,
      clipData.file_path,
      clipData.thumbnail_path,
      clipData.music_track,
      clipData.effects_applied,
      clipData.status || 'processing'
    );
    
    return this.findById(id);
  }

  static findById(id) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM clips WHERE id = ?');
    return stmt.get(id);
  }

  static findByVideoId(videoId) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM clips WHERE video_id = ? ORDER BY start_time ASC');
    return stmt.all(videoId);
  }

  static findAll() {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT c.*, v.title as video_title, v.source_type 
      FROM clips c 
      JOIN videos v ON c.video_id = v.id 
      ORDER BY c.created_at DESC
    `);
    return stmt.all();
  }

  static updateStatus(id, status) {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE clips 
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
      UPDATE clips 
      SET ${fields}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    
    return stmt.run(...values, id);
  }

  static delete(id) {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM clips WHERE id = ?');
    return stmt.run(id);
  }

  static deleteByVideoId(videoId) {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM clips WHERE video_id = ?');
    return stmt.run(videoId);
  }

  static incrementViewCount(id) {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE clips 
      SET view_count = view_count + 1, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(id);
  }

  static findReadyForExport() {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT * FROM clips 
      WHERE status = 'completed' AND file_path IS NOT NULL 
      ORDER BY created_at DESC
    `);
    return stmt.all();
  }
}

module.exports = ClipModel;
