const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/leads.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    instagram_user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    full_name TEXT,
    comment_text TEXT,
    comment_id TEXT UNIQUE NOT NULL,
    post_id TEXT NOT NULL,
    keyword_matched TEXT,
    dm_sent INTEGER DEFAULT 0,
    dm_sent_at DATETIME,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS keywords (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT UNIQUE NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS dm_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    template TEXT NOT NULL,
    is_default INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bot_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_leads_user_id ON leads(instagram_user_id);
  CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
  CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
`);

// Insert default DM template
const defaultTemplateExists = db.prepare('SELECT COUNT(*) as count FROM dm_templates WHERE is_default = 1').get();
if (defaultTemplateExists.count === 0) {
  db.prepare(`
    INSERT INTO dm_templates (name, template, is_default)
    VALUES (?, ?, ?)
  `).run(
    'Default Offer',
    'Hi {username}! 👋 Thanks for your interest! We\'d love to share more details about our offer. Please visit {link} or reply with your email for more info. Looking forward to connecting!',
    1
  );
}

module.exports = db;
