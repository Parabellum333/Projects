const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'adcopy.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create campaigns table
db.exec(`
  CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT NOT NULL,
    target_audience TEXT NOT NULL,
    platform TEXT NOT NULL CHECK(platform IN ('Google Ads', 'Meta')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create ad_variants table
db.exec(`
  CREATE TABLE IF NOT EXISTS ad_variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER NOT NULL,
    headline TEXT NOT NULL,
    description TEXT NOT NULL,
    clicks INTEGER DEFAULT 0,
    impressions INTEGER DEFAULT 0,
    conversions INTEGER DEFAULT 0,
    is_winner BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
  )
`);

// Create performance_logs table for tracking changes over time
db.exec(`
  CREATE TABLE IF NOT EXISTS performance_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variant_id INTEGER NOT NULL,
    clicks INTEGER DEFAULT 0,
    impressions INTEGER DEFAULT 0,
    conversions INTEGER DEFAULT 0,
    logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (variant_id) REFERENCES ad_variants(id) ON DELETE CASCADE
  )
`);

// Create indexes for better query performance
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_campaigns_platform ON campaigns(platform);
  CREATE INDEX IF NOT EXISTS idx_variants_campaign_id ON ad_variants(campaign_id);
  CREATE INDEX IF NOT EXISTS idx_variants_is_winner ON ad_variants(is_winner);
  CREATE INDEX IF NOT EXISTS idx_performance_variant_id ON performance_logs(variant_id);
`);

console.log('Database initialized successfully');

module.exports = db;
