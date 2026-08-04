const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'shopify_cart_recovery.db');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Shops table - stores connected Shopify stores
  db.run(`
    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_domain TEXT UNIQUE NOT NULL,
      access_token TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Carts table - stores abandoned cart information
  db.run(`
    CREATE TABLE IF NOT EXISTS carts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      cart_id TEXT NOT NULL,
      customer_email TEXT,
      customer_phone TEXT,
      customer_name TEXT,
      cart_data TEXT,
      total_price REAL,
      currency TEXT,
      recovery_url TEXT,
      status TEXT DEFAULT 'abandoned',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id),
      UNIQUE(shop_id, cart_id)
    )
  `);

  // Email templates table
  db.run(`
    CREATE TABLE IF NOT EXISTS email_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      template_type TEXT NOT NULL,
      subject TEXT,
      body TEXT,
      delay_hours INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id)
    )
  `);

  // SMS templates table
  db.run(`
    CREATE TABLE IF NOT EXISTS sms_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      template_type TEXT NOT NULL,
      message TEXT,
      delay_hours INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id)
    )
  `);

  // Sent emails tracking
  db.run(`
    CREATE TABLE IF NOT EXISTS emails_sent (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id INTEGER NOT NULL,
      template_type TEXT NOT NULL,
      recipient_email TEXT,
      status TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cart_id) REFERENCES carts(id)
    )
  `);

  // Sent SMS tracking
  db.run(`
    CREATE TABLE IF NOT EXISTS sms_sent (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id INTEGER NOT NULL,
      template_type TEXT NOT NULL,
      recipient_phone TEXT,
      status TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cart_id) REFERENCES carts(id)
    )
  `);

  // Settings table
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      setting_key TEXT NOT NULL,
      setting_value TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id),
      UNIQUE(shop_id, setting_key)
    )
  `);

  // Statistics view
  db.run(`
    CREATE VIEW IF NOT EXISTS cart_stats AS
    SELECT 
      s.shop_domain,
      COUNT(c.id) as total_carts,
      SUM(CASE WHEN c.status = 'recovered' THEN 1 ELSE 0 END) as recovered_carts,
      SUM(CASE WHEN c.status = 'recovered' THEN c.total_price ELSE 0 END) as recovered_value,
      SUM(c.total_price) as total_potential_value
    FROM shops s
    LEFT JOIN carts c ON s.id = c.shop_id
    GROUP BY s.id
  `);

  console.log('Database initialized successfully');
});

module.exports = db;
