const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'database.sqlite');

// Conectare la baza de date
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Eroare la conectarea la baza de date:', err.message);
  } else {
    console.log('Conectat la baza de date SQLite.');
  }
});

// Creare tabele
db.serialize(() => {
  // Tabela pentru admini
  db.run(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela pentru videoclipuri
  db.run(`
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT UNIQUE NOT NULL,
      original_title TEXT,
      original_thumbnail TEXT,
      views_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela pentru titluri alternative
  db.run(`
    CREATE TABLE IF NOT EXISTS alternative_titles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      thumbnail TEXT,
      submitted_by TEXT,
      votes INTEGER DEFAULT 0,
      reports INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      is_approved BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )
  `);

  // Tabela pentru voturi
  db.run(`
    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alternative_title_id INTEGER NOT NULL,
      user_identifier TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (alternative_title_id) REFERENCES alternative_titles(id) ON DELETE CASCADE,
      UNIQUE(alternative_title_id, user_identifier)
    )
  `);

  // Tabela pentru rapoarte
  db.run(`
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alternative_title_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reported_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (alternative_title_id) REFERENCES alternative_titles(id) ON DELETE CASCADE
    )
  `);

  // Insert admin default (doar dacă nu există)
  const bcrypt = require('bcryptjs');
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@clickbait-replacer.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  
  db.get('SELECT * FROM admins WHERE email = ?', [adminEmail], (err, row) => {
    if (!row) {
      const hash = bcrypt.hashSync(adminPassword, 10);
      db.run(
        'INSERT INTO admins (email, password_hash) VALUES (?, ?)',
        [adminEmail, hash],
        (err) => {
          if (err) {
            console.error('Eroare la crearea adminului:', err.message);
          } else {
            console.log('Admin default creat cu succes.');
          }
        }
      );
    }
  });
});

module.exports = db;
