const Database = require('better-sqlite3');
const path = require('path');
const config = require('./config/config');
const fs = require('fs');

// Ensure data directory exists
const dbDir = path.dirname(config.database.path);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(config.database.path);

// Enable FTS5 and create tables
db.exec(`
  -- Products table for indexed search
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    shopify_id TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    vendor TEXT,
    product_type TEXT,
    tags TEXT,
    price_min REAL,
    price_max REAL,
    available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    priority INTEGER DEFAULT 0
  );

  -- FTS5 virtual table for full-text search
  CREATE VIRTUAL TABLE IF NOT EXISTS products_fts USING fts5(
    title,
    description,
    vendor,
    product_type,
    tags,
    content='products',
    content_rowid='id'
  );

  -- Triggers to keep FTS index in sync
  CREATE TRIGGER IF NOT EXISTS products_ai AFTER INSERT ON products BEGIN
    INSERT INTO products_fts(rowid, title, description, vendor, product_type, tags)
    VALUES (new.id, new.title, new.description, new.vendor, new.product_type, new.tags);
  END;

  CREATE TRIGGER IF NOT EXISTS products_ad AFTER DELETE ON products BEGIN
    INSERT INTO products_fts(products_fts, rowid, title, description, vendor, product_type, tags)
    VALUES('delete', old.id, old.title, old.description, old.vendor, old.product_type, old.tags);
  END;

  CREATE TRIGGER IF NOT EXISTS products_au AFTER UPDATE ON products BEGIN
    INSERT INTO products_fts(products_fts, rowid, title, description, vendor, product_type, tags)
    VALUES('delete', old.id, old.title, old.description, old.vendor, old.product_type, old.tags);
    INSERT INTO products_fts(rowid, title, description, vendor, product_type, tags)
    VALUES (new.id, new.title, new.description, new.vendor, new.product_type, new.tags);
  END;

  -- Common misspellings table for spell correction
  CREATE TABLE IF NOT EXISTS spell_corrections (
    id INTEGER PRIMARY KEY,
    wrong_word TEXT UNIQUE NOT NULL,
    correct_word TEXT NOT NULL
  );

  -- Search analytics table
  CREATE TABLE IF NOT EXISTS search_analytics (
    id INTEGER PRIMARY KEY,
    query TEXT NOT NULL,
    results_count INTEGER,
    clicked_product_id TEXT,
    shop_domain TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Insert common misspellings
  INSERT OR IGNORE INTO spell_corrections (wrong_word, correct_word) VALUES
    ('iphon', 'iphone'),
    ('samsng', 'samsung'),
    ('nikee', 'nike'),
    ('adiddas', 'adidas'),
    ('puma ', 'puma'),
    ('reebok ', 'reebok'),
    ('laptap', 'laptop'),
    ('headfone', 'headphone'),
    ('bluetoth', 'bluetooth'),
    ('wireles', 'wireless'),
    ('cotton ', 'cotton'),
    ('polyester ', 'polyester'),
    ('sneakers ', 'sneakers'),
    ('trainers ', 'trainers'),
    ('jacket ', 'jacket'),
    ('dress ', 'dress'),
    ('shirt ', 'shirt'),
    ('pants ', 'pants'),
    ('jeans ', 'jeans');
`);

module.exports = db;
