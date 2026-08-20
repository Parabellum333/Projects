const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const config = require('../config');

const dbPath = path.resolve(config.database.path);

// Ensure data directory exists
const fs = require('fs');
const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  // Create search history table
  db.run(`
    CREATE TABLE IF NOT EXISTS search_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query_type TEXT NOT NULL,
      search_params TEXT,
      results_count INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating search_history table:', err.message);
    } else {
      console.log('search_history table ready');
    }
  });

  // Create saved products table
  db.run(`
    CREATE TABLE IF NOT EXISTS saved_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT UNIQUE,
      product_name TEXT,
      category TEXT,
      price REAL,
      sales INTEGER,
      gmv REAL,
      conversion_rate REAL,
      rating REAL,
      country TEXT,
      data JSON,
      saved_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating saved_products table:', err.message);
    } else {
      console.log('saved_products table ready');
    }
  });

  // Create competitor analysis table
  db.run(`
    CREATE TABLE IF NOT EXISTS competitor_analysis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT,
      competitor_id TEXT,
      competitor_name TEXT,
      price REAL,
      sales INTEGER,
      rating REAL,
      analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating competitor_analysis table:', err.message);
    } else {
      console.log('competitor_analysis table ready');
    }
  });
}

module.exports = db;
