const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config');

class EmailDatabase {
  constructor() {
    // Ensure data directory exists
    const dataDir = path.dirname(config.database.path);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new Database(config.database.path);
    this.initializeTables();
  }

  initializeTables() {
    // Create history table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS email_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject TEXT NOT NULL,
        points TEXT NOT NULL,
        recipient TEXT,
        variants TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create index for faster queries
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_email_history_created_at 
      ON email_history(created_at DESC)
    `);
  }

  saveEmail(data) {
    const insert = this.db.prepare(`
      INSERT INTO email_history (subject, points, recipient, variants)
      VALUES (?, ?, ?, ?)
    `);

    return insert.run(
      data.subject,
      data.points,
      data.recipient || null,
      JSON.stringify(data.variants)
    );
  }

  getHistory(limit = 50, offset = 0) {
    const select = this.db.prepare(`
      SELECT id, subject, points, recipient, created_at
      FROM email_history
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `);

    return select.all(limit, offset);
  }

  getEmailById(id) {
    const select = this.db.prepare(`
      SELECT * FROM email_history
      WHERE id = ?
    `);

    return select.get(id);
  }

  deleteEmail(id) {
    const del = this.db.prepare(`
      DELETE FROM email_history
      WHERE id = ?
    `);

    return del.run(id);
  }

  clearHistory() {
    const del = this.db.prepare(`
      DELETE FROM email_history
    `);

    return del.run();
  }

  searchEmails(query) {
    const search = this.db.prepare(`
      SELECT id, subject, points, recipient, created_at
      FROM email_history
      WHERE subject LIKE ? OR points LIKE ? OR recipient LIKE ?
      ORDER BY created_at DESC
      LIMIT 50
    `);

    const searchTerm = `%${query}%`;
    return search.all(searchTerm, searchTerm, searchTerm);
  }

  close() {
    this.db.close();
  }
}

module.exports = EmailDatabase;
