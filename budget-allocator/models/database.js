const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/budget_allocator.db');
const db = new Database(dbPath);

// Initialize database tables
db.exec(`
  CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel TEXT NOT NULL,
    campaign_name TEXT,
    date DATE NOT NULL,
    spend REAL NOT NULL,
    impressions INTEGER,
    clicks INTEGER,
    conversions INTEGER,
    revenue REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    total_budget REAL NOT NULL,
    google_ads_allocation REAL,
    meta_allocation REAL,
    tiktok_allocation REAL,
    predicted_revenue REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_campaigns_date ON campaigns(date);
  CREATE INDEX IF NOT EXISTS idx_campaigns_channel ON campaigns(channel);
`);

module.exports = db;
