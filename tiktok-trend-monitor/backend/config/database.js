require('dotenv').config();

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../database/trends.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Eroare la conectarea bazei de date:', err.message);
  } else {
    console.log('Conectat la baza de date SQLite.');
  }
});

// Inițializare asincronă a bazei de date
function initializeDatabase() {
  // Tabelul pentru trend-uri
  db.run(`
    CREATE TABLE IF NOT EXISTS trends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('sound', 'hashtag', 'effect')),
      name TEXT NOT NULL,
      category TEXT,
      country TEXT DEFAULT 'global',
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      video_count INTEGER DEFAULT 0,
      trend_score REAL DEFAULT 0,
      is_viral INTEGER DEFAULT 0,
      notified INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabelul pentru istoric trend-uri
  db.run(`
    CREATE TABLE IF NOT EXISTS trend_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trend_id INTEGER NOT NULL,
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      video_count INTEGER DEFAULT 0,
      trend_score REAL DEFAULT 0,
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trend_id) REFERENCES trends(id) ON DELETE CASCADE
    )
  `);

  // Tabelul pentru utilizatori și alerte
  db.run(`
    CREATE TABLE IF NOT EXISTS user_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      trend_type TEXT,
      category TEXT,
      country TEXT,
      view_threshold INTEGER DEFAULT 100000,
      like_threshold INTEGER DEFAULT 10000,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabelul pentru notificări trimise
  db.run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      trend_id INTEGER NOT NULL,
      trend_name TEXT NOT NULL,
      trend_type TEXT NOT NULL,
      message TEXT NOT NULL,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trend_id) REFERENCES trends(id)
    )
  `);

  // Indexuri pentru performanță
  db.run(`CREATE INDEX IF NOT EXISTS idx_trends_type ON trends(type)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_trends_category ON trends(category)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_trends_country ON trends(country)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_trends_viral ON trends(is_viral)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_history_trend_id ON trend_history(trend_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_history_recorded_at ON trend_history(recorded_at)`);

  console.log('Baza de date a fost inițializată cu succes.');
}

// Inițializează baza de date imediat
initializeDatabase();

module.exports = db;
