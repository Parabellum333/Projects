const db = require('../database/init');

class ProjectModel {
  static create(project) {
    const stmt = db.prepare(`
      INSERT INTO projects (id, title, original_video_path, status)
      VALUES (@id, @title, @original_video_path, @status)
    `);
    
    return stmt.run({
      id: project.id,
      title: project.title,
      original_video_path: project.original_video_path,
      status: 'uploaded'
    });
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM projects WHERE id = ?');
    return stmt.get(id);
  }

  static getAll() {
    const stmt = db.prepare('SELECT * FROM projects ORDER BY created_at DESC');
    return stmt.all();
  }

  static updateStatus(id, status, additionalFields = {}) {
    const fields = ['status', 'updated_at'];
    const values = [status, new Date().toISOString()];
    
    for (const [key, value] of Object.entries(additionalFields)) {
      if (value !== undefined) {
        fields.push(key);
        values.push(value);
      }
    }
    
    const placeholders = fields.map(() => '?').join(', ');
    const setClause = fields.map(f => `${f} = ?`).join(', ');
    
    const stmt = db.prepare(`UPDATE projects SET ${setClause} WHERE id = ?`);
    return stmt.run(...values, id);
  }

  static update(id, fields) {
    const keys = Object.keys(fields);
    const values = Object.values(fields);
    
    if (keys.length === 0) return;
    
    const setClause = keys.map(k => `${k} = ?`).join(', ');
    values.push(new Date().toISOString(), id);
    
    const stmt = db.prepare(`UPDATE projects SET ${setClause}, updated_at = ? WHERE id = ?`);
    return stmt.run(...values);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM projects WHERE id = ?');
    return stmt.run(id);
  }
}

module.exports = ProjectModel;
