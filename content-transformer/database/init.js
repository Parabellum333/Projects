const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'content_transformer.db');
const db = new Database(dbPath);

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS transformations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_text TEXT NOT NULL,
    x_thread TEXT,
    youtube_script TEXT,
    linkedin_post TEXT,
    instagram_reel TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

module.exports = db;
