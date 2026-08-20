const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'seo_evaluator.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create evaluations table
db.exec(`
  CREATE TABLE IF NOT EXISTS evaluations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT,
    title TEXT,
    keywords TEXT,
    word_count INTEGER,
    char_count INTEGER,
    sentence_count INTEGER,
    paragraph_count INTEGER,
    avg_words_per_sentence REAL,
    readability_score REAL,
    keyword_density TEXT,
    suggestions TEXT,
    ai_analysis TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create index for faster queries
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_evaluations_created_at ON evaluations(created_at)
`);

// Create index for URL searches
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_evaluations_url ON evaluations(url)
`);

console.log('Database initialized successfully at:', dbPath);

module.exports = db;
