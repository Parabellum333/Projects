const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config/config');

// Ensure data directory exists
const dataDir = path.dirname(config.database.path);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(config.database.path);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create stores table
db.exec(`
  CREATE TABLE IF NOT EXISTS stores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shopify_store_name TEXT UNIQUE NOT NULL,
    shopify_domain TEXT,
    access_token TEXT,
    owner_email TEXT,
    niche TEXT,
    store_name TEXT,
    store_slogan TEXT,
    store_description TEXT,
    theme_id TEXT,
    status TEXT DEFAULT 'pending',
    progress INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create products table
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL,
    shopify_product_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    vendor TEXT,
    product_type TEXT,
    tags TEXT,
    price REAL,
    compare_price REAL,
    sku TEXT,
    inventory_quantity INTEGER DEFAULT 0,
    image_url TEXT,
    seo_title TEXT,
    seo_description TEXT,
    status TEXT DEFAULT 'pending',
    shopify_sync_status TEXT DEFAULT 'not_synced',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
  )
`);

// Create build_logs table
db.exec(`
  CREATE TABLE IF NOT EXISTS build_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL,
    step TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
  )
`);

// Create collections table
db.exec(`
  CREATE TABLE IF NOT EXISTS collections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id INTEGER NOT NULL,
    shopify_collection_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    handle TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
  )
`);

console.log('Database initialized successfully');

module.exports = db;
