const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/branding.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db;

/**
 * Initialize database and create tables
 */
function initializeDatabase() {
  db = new Database(dbPath);
  
  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Create branding_settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS branding_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id TEXT UNIQUE NOT NULL,
      logo_path TEXT,
      brand_colors TEXT DEFAULT '{"primary": "#000000", "secondary": "#ffffff"}',
      thank_you_message TEXT DEFAULT 'Thank you for your order!',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create orders table
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shopify_order_id TEXT UNIQUE NOT NULL,
      shop_id TEXT NOT NULL,
      order_number INTEGER,
      customer_name TEXT,
      customer_email TEXT,
      shipping_address TEXT,
      total_price REAL,
      currency TEXT,
      items TEXT,
      invoice_pdf TEXT,
      label_pdf TEXT,
      card_pdf TEXT,
      status TEXT DEFAULT 'pending',
      sent_to_supplier BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create supplier_logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS supplier_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      method TEXT,
      recipient TEXT,
      status TEXT,
      response TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `);

  console.log('Database initialized successfully!');
  return db;
}

/**
 * Get database instance
 */
function getDb() {
  if (!db) {
    return initializeDatabase();
  }
  return db;
}

/**
 * Close database connection
 */
function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  initializeDatabase,
  getDb,
  closeDatabase
};
