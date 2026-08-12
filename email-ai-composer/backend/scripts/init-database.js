#!/usr/bin/env node

/**
 * Script to initialize the SQLite database
 * Run this before starting the server for the first time
 */

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

// Get database path from config or use default
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'email_ai_composer.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  console.log(`Creating data directory: ${dataDir}`);
  fs.mkdirSync(dataDir, { recursive: true });
}

console.log(`Initializing database at: ${dbPath}`);

try {
  const db = new Database(dbPath);

  // Create email_history table
  console.log('Creating email_history table...');
  db.exec(`
    CREATE TABLE IF NOT EXISTS email_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject TEXT NOT NULL,
      points TEXT NOT NULL,
      recipient TEXT,
      variants TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index for faster queries
  console.log('Creating index on created_at...');
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_email_history_created_at 
    ON email_history(created_at DESC)
  `);

  // Verify tables
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('\nTables created:');
  tables.forEach(table => {
    console.log(`  - ${table.name}`);
  });

  db.close();
  console.log('\n✅ Database initialized successfully!');

} catch (error) {
  console.error('❌ Error initializing database:', error.message);
  process.exit(1);
}
