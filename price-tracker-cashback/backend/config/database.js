const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../data/price_tracker.db'));

// Initialize database tables
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    url TEXT UNIQUE NOT NULL,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'RON',
    target_price REAL,
    cashback_rate REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS price_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    product_url TEXT NOT NULL,
    product_name TEXT,
    price REAL NOT NULL,
    old_price REAL,
    currency TEXT DEFAULT 'RON',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS cashback_offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL,
    store_domain TEXT NOT NULL,
    rate REAL NOT NULL,
    description TEXT,
    active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS user_cashback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_url TEXT NOT NULL,
    product_name TEXT,
    cashback_rate REAL,
    status TEXT DEFAULT 'pending',
    activated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_url) REFERENCES products(url)
  )
`);

// Create indexes
db.exec(`CREATE INDEX IF NOT EXISTS idx_products_url ON products(url)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_price_history_url ON price_history(product_url)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_price_history_timestamp ON price_history(timestamp)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_cashback_store ON cashback_offers(store_domain)`);

module.exports = db;
