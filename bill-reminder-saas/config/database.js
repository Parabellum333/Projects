const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      stripe_customer_id TEXT,
      paypal_payer_id TEXT,
      subscription_status TEXT DEFAULT 'inactive',
      subscription_start_date DATETIME,
      subscription_end_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Bills table
  db.run(`
    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      due_date DATETIME NOT NULL,
      payment_method TEXT CHECK(payment_method IN ('stripe', 'paypal', 'manual')) DEFAULT 'manual',
      payment_link TEXT,
      status TEXT CHECK(status IN ('pending', 'paid', 'overdue', 'reminded')) DEFAULT 'pending',
      stripe_payment_intent_id TEXT,
      paypal_order_id TEXT,
      reminder_3days_sent BOOLEAN DEFAULT 0,
      reminder_7days_sent BOOLEAN DEFAULT 0,
      reminder_14days_sent BOOLEAN DEFAULT 0,
      last_reminder_sent DATETIME,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Reminders log table
  db.run(`
    CREATE TABLE IF NOT EXISTS reminders_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_id INTEGER NOT NULL,
      reminder_type TEXT CHECK(reminder_type IN ('3days', '7days', '14days')) NOT NULL,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      email_status TEXT DEFAULT 'sent',
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE
    )
  `);

  // Payment history table
  db.run(`
    CREATE TABLE IF NOT EXISTS payment_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      payment_method TEXT CHECK(payment_method IN ('stripe', 'paypal')) NOT NULL,
      transaction_id TEXT NOT NULL,
      status TEXT CHECK(status IN ('completed', 'pending', 'failed')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('Database tables initialized');
}

module.exports = db;
