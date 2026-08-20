const Database = require('better-sqlite3');
const path = require('path');
const config = require('../config');

const dbPath = path.resolve(__dirname, '../../', config.database.path);
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  -- Platform connections table
  CREATE TABLE IF NOT EXISTS platform_connections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL UNIQUE,
    access_token TEXT,
    refresh_token TEXT,
    expires_at INTEGER,
    seller_id TEXT,
    connected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Orders table (unified)
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform_order_id TEXT NOT NULL,
    platform TEXT NOT NULL,
    shopify_order_id TEXT,
    customer_name TEXT,
    customer_email TEXT,
    total_amount REAL,
    currency TEXT,
    status TEXT DEFAULT 'pending',
    fulfillment_status TEXT DEFAULT 'unfulfilled',
    tracking_number TEXT,
    tracking_company TEXT,
    tracking_url TEXT,
    items_json TEXT,
    shipping_address_json TEXT,
    created_at_platform DATETIME,
    synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(platform, platform_order_id)
  );

  -- Order items table
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    sku TEXT,
    product_name TEXT,
    quantity INTEGER,
    price REAL,
    platform_product_id TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  -- Bulk processing jobs
  CREATE TABLE IF NOT EXISTS bulk_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    total_orders INTEGER,
    processed_orders INTEGER DEFAULT 0,
    failed_orders INTEGER DEFAULT 0,
    result_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  );

  -- Monthly reports cache
  CREATE TABLE IF NOT EXISTS monthly_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_month TEXT NOT NULL,
    platform TEXT NOT NULL,
    total_orders INTEGER,
    total_revenue REAL,
    fulfilled_orders INTEGER,
    pending_orders INTEGER,
    cancelled_orders INTEGER,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(report_month, platform)
  );

  -- Create indexes for better performance
  CREATE INDEX IF NOT EXISTS idx_orders_platform ON orders(platform);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at_platform);
  CREATE INDEX IF NOT EXISTS idx_orders_shopify_id ON orders(shopify_order_id);
  CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
`);

console.log('Database initialized successfully at:', dbPath);

module.exports = db;
