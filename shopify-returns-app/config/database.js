require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/returns.db');

// Ensure data directory exists
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_domain TEXT UNIQUE NOT NULL,
    access_token TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS return_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id TEXT UNIQUE NOT NULL,
    shop_id INTEGER NOT NULL,
    order_id TEXT NOT NULL,
    customer_id TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    items JSON NOT NULL,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    refund_amount REAL NOT NULL,
    refund_type TEXT DEFAULT 'partial',
    shipping_cost REAL DEFAULT 0,
    is_free_return INTEGER DEFAULT 0,
    tracking_number TEXT,
    label_path TEXT,
    supplier_notified INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id)
  );

  CREATE TABLE IF NOT EXISTS return_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    rule_name TEXT NOT NULL,
    condition_type TEXT NOT NULL,
    condition_value REAL NOT NULL,
    action TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id)
  );

  CREATE TABLE IF NOT EXISTS return_statistics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    total_returns INTEGER DEFAULT 0,
    total_refund_amount REAL DEFAULT 0,
    last_return_date DATETIME,
    FOREIGN KEY (shop_id) REFERENCES shops(id)
  );

  CREATE INDEX IF NOT EXISTS idx_returns_shop ON return_requests(shop_id);
  CREATE INDEX IF NOT EXISTS idx_returns_status ON return_requests(status);
  CREATE INDEX IF NOT EXISTS idx_returns_order ON return_requests(order_id);
  CREATE INDEX IF NOT EXISTS idx_rules_shop ON return_rules(shop_id);
  CREATE INDEX IF NOT EXISTS idx_stats_shop ON return_statistics(shop_id);
`);

module.exports = db;
