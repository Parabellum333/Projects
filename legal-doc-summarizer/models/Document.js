const db = require('../database/init');

class Document {
  static create(id, filename, originalName, fileSize) {
    const stmt = db.prepare(`
      INSERT INTO documents (id, filename, original_name, file_size, status)
      VALUES (?, ?, ?, ?, 'pending')
    `);
    return stmt.run(id, filename, originalName, fileSize);
  }

  static getById(id) {
    const stmt = db.prepare('SELECT * FROM documents WHERE id = ?');
    return stmt.get(id);
  }

  static getAll(limit = 50, offset = 0) {
    const stmt = db.prepare(`
      SELECT * FROM documents 
      ORDER BY upload_date DESC 
      LIMIT ? OFFSET ?
    `);
    return stmt.all(limit, offset);
  }

  static updateStatus(id, status) {
    const stmt = db.prepare(`
      UPDATE documents SET status = ? WHERE id = ?
    `);
    return stmt.run(status, id);
  }

  static updateSummary(id, summary, simpleLanguageSummary, keyClauses) {
    const stmt = db.prepare(`
      UPDATE documents 
      SET status = 'completed', 
          summary = ?, 
          simple_language_summary = ?, 
          key_clauses = ?
      WHERE id = ?
    `);
    return stmt.run(summary, simpleLanguageSummary, keyClauses, id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM documents WHERE id = ?');
    return stmt.run(id);
  }

  static getCount() {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM documents');
    return stmt.get();
  }

  static logAction(documentId, action, details) {
    const stmt = db.prepare(`
      INSERT INTO processing_log (document_id, action, details)
      VALUES (?, ?, ?)
    `);
    return stmt.run(documentId, action, details);
  }

  static getProcessingLog(documentId) {
    const stmt = db.prepare(`
      SELECT * FROM processing_log 
      WHERE document_id = ? 
      ORDER BY created_at DESC
    `);
    return stmt.all(documentId);
  }
}

module.exports = Document;
