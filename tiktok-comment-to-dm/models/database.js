const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config');

// Ensure data directory exists
const dbDir = path.dirname(config.database.path);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(config.database.path);

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tiktok_user_id TEXT UNIQUE NOT NULL,
    username TEXT NOT NULL,
    comment_id TEXT,
    comment_text TEXT,
    video_id TEXT,
    dm_sent INTEGER DEFAULT 0,
    dm_sent_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    comment_id TEXT UNIQUE NOT NULL,
    tiktok_user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    text TEXT,
    video_id TEXT,
    matched_keywords TEXT,
    processed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS dm_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER,
    tiktok_user_id TEXT NOT NULL,
    message TEXT,
    status TEXT,
    error TEXT,
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lead_id) REFERENCES leads(id)
  )
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_leads_username ON leads(username);
  CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
  CREATE INDEX IF NOT EXISTS idx_comments_processed ON comments(processed);
  CREATE INDEX IF NOT EXISTS idx_dm_logs_sent_at ON dm_logs(sent_at);
`);

module.exports = db;
