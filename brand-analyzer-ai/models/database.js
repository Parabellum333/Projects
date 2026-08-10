const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../data/brand_analyzer.db');

// Creare conexiune la baza de date
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Eroare la conectarea la baza de date:', err.message);
  } else {
    console.log('Conectat la baza de date SQLite.');
    initializeDatabase();
  }
});

function initializeDatabase() {
  // Tabel pentru branduri
  db.run(`
    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      website_url TEXT,
      social_links TEXT,
      tone TEXT,
      style TEXT,
      main_topics TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Eroare la crearea tabelului brands:', err.message);
    }
  });

  // Tabel pentru analize
  db.run(`
    CREATE TABLE IF NOT EXISTS analyses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_id INTEGER,
      website_content TEXT,
      social_content TEXT,
      files_data TEXT,
      llm_recommendations TEXT,
      prompt_recommendations TEXT,
      production_plan TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (brand_id) REFERENCES brands(id)
    )
  `, (err) => {
    if (err) {
      console.error('Eroare la crearea tabelului analyses:', err.message);
    }
  });

  // Tabel pentru fișiere uploadate
  db.run(`
    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_id INTEGER,
      filename TEXT NOT NULL,
      filepath TEXT NOT NULL,
      filetype TEXT,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (brand_id) REFERENCES brands(id)
    )
  `, (err) => {
    if (err) {
      console.error('Eroare la crearea tabelului files:', err.message);
    }
  });

  console.log('Baza de date inițializată cu succes.');
}

module.exports = db;
