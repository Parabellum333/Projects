const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'traffic.db');
const db = new Database(dbPath);

// Creare tabele
db.exec(`
  CREATE TABLE IF NOT EXISTS traffic_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    user_agent TEXT,
    ip_address TEXT,
    timestamp INTEGER NOT NULL,
    click_timestamps TEXT,
    time_between_clicks TEXT,
    is_bot INTEGER DEFAULT 0,
    bot_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS bot_patterns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pattern_name TEXT NOT NULL,
    description TEXT,
    threshold REAL,
    enabled INTEGER DEFAULT 1
  )
`);

// Inserare pattern-uri default
const patterns = [
  ['rapid_clicks', 'Click-uri prea rapide (< 100ms)', 100],
  ['uniform_timing', 'Timing uniform între click-uri (deviație < 50ms)', 50],
  ['headless_browser', 'Browser headless detectat', 0],
  ['known_bot_ua', 'User Agent de bot cunoscut', 0],
  ['no_mouse_movement', 'Fără mișcare mouse detectată', 0]
];

const insertPattern = db.prepare(`
  INSERT OR IGNORE INTO bot_patterns (pattern_name, description, threshold, enabled)
  VALUES (?, ?, ?, 1)
`);

for (const pattern of patterns) {
  insertPattern.run(pattern[0], pattern[1], pattern[2]);
}

console.log('Baza de date inițializată cu succes!');
console.log(`Database path: ${dbPath}`);

db.close();
