const path = require('path');
const Database = require('better-sqlite3');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/shopify_notifications.db');

// Ensure data directory exists
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create shops table
db.exec(`
  CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT UNIQUE NOT NULL,
    shop_name TEXT,
    access_token TEXT NOT NULL,
    scope TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create settings table for notification customization
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    enabled INTEGER DEFAULT 1,
    notification_text TEXT DEFAULT '{customer} a cumpărat {product}',
    emoji TEXT DEFAULT '🛒',
    bg_color TEXT DEFAULT '#2c3e50',
    text_color TEXT DEFAULT '#ffffff',
    display_time INTEGER DEFAULT 5000,
    position TEXT DEFAULT 'bottom-left',
    show_image INTEGER DEFAULT 1,
    max_notifications INTEGER DEFAULT 5,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
  )
`);

// Create notifications cache table
db.exec(`
  CREATE TABLE IF NOT EXISTS notifications_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    order_id TEXT NOT NULL,
    customer_name TEXT,
    product_name TEXT,
    product_image TEXT,
    variant_title TEXT,
    quantity INTEGER DEFAULT 1,
    total_price TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
    UNIQUE(shop_id, order_id)
  )
`);

// Create script_tags table to track injected scripts
db.exec(`
  CREATE TABLE IF NOT EXISTS script_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    shopify_script_tag_id TEXT,
    src TEXT NOT NULL,
    event TEXT DEFAULT 'onload',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
  )
`);

console.log('Database initialized successfully');

module.exports = db;
