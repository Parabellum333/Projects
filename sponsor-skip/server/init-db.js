const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS segments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    videoId TEXT NOT NULL,
    startTime REAL NOT NULL,
    endTime REAL NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('sponsor', 'intro', 'outro', 'self-promo')),
    votes INTEGER DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    segmentId INTEGER NOT NULL,
    userId TEXT NOT NULL,
    voteType INTEGER NOT NULL CHECK(voteType IN (-1, 1)),
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (segmentId) REFERENCES segments(id) ON DELETE CASCADE,
    UNIQUE(segmentId, userId)
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    isAdmin BOOLEAN DEFAULT FALSE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_videoId ON segments(videoId);
  CREATE INDEX IF NOT EXISTS idx_category ON segments(category);
`);

console.log('Database initialized successfully');
module.exports = db;
