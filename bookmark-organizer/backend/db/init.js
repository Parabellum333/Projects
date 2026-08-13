// Inițializare bază de date SQLite
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'bookmarks.db');
const db = new Database(dbPath);

console.log('Inițializare bază de date...', dbPath);

// Creează tabelele
db.exec(`
  -- Tabela utilizatori
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    last_sync INTEGER
  );

  -- Tabela bookmark-uri
  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    parent_id TEXT,
    date_added INTEGER,
    date_modified INTEGER,
    synced_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Index pentru căutare rapidă
  CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id);
  CREATE INDEX IF NOT EXISTS idx_bookmarks_url ON bookmarks(url);
  CREATE INDEX IF NOT EXISTS idx_bookmarks_title ON bookmarks(title);

  -- Tabela etichete
  CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    bookmark_id TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, bookmark_id, name)
  );

  -- Index pentru etichete
  CREATE INDEX IF NOT EXISTS idx_tags_user ON tags(user_id);
  CREATE INDEX IF NOT EXISTS idx_tags_bookmark ON tags(bookmark_id);

  -- Tabela foldere inteligente
  CREATE TABLE IF NOT EXISTS smart_folders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    keywords TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Tabela istoric sincronizări
  CREATE TABLE IF NOT EXISTS sync_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    synced_at INTEGER DEFAULT (strftime('%s', 'now')),
    bookmarks_count INTEGER,
    tags_count INTEGER,
    status TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_sync_history_user ON sync_history(user_id);
`);

// Inserează date de test (opțional)
console.log('Tabele create cu succes!');

// Verifică structura tabelelor
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tabele existente:', tables.map(t => t.name));

db.close();
console.log('Baza de date inițializată cu succes!');
