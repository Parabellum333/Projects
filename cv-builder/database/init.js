const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'cv_builder.db');

// Creare conexiune la baza de date
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Eroare la conectarea la baza de date:', err.message);
  } else {
    console.log('Conectat la baza de date SQLite.');
    initializeDatabase();
  }
});

function initializeDatabase() {
  // Tabelul users
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabelul cvs
  db.run(`
    CREATE TABLE IF NOT EXISTS cvs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      original_content TEXT,
      optimized_content TEXT,
      job_description TEXT,
      keywords TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Tabelul cover_letters
  db.run(`
    CREATE TABLE IF NOT EXISTS cover_letters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      cv_id INTEGER,
      content TEXT NOT NULL,
      job_description TEXT,
      company_name TEXT,
      position TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (cv_id) REFERENCES cvs(id) ON DELETE SET NULL
    )
  `);

  // Tabelul projects (istoric generări)
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      cv_id INTEGER,
      cover_letter_id INTEGER,
      status TEXT DEFAULT 'completed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (cv_id) REFERENCES cvs(id) ON DELETE SET NULL,
      FOREIGN KEY (cover_letter_id) REFERENCES cover_letters(id) ON DELETE SET NULL
    )
  `);

  console.log('Baza de date inițializată cu succes.');
}

module.exports = db;
