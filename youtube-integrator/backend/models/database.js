const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'database.sqlite');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  -- Users table
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    google_id TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    access_token TEXT,
    refresh_token TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Videos table for analytics
  CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT UNIQUE NOT NULL,
    title TEXT,
    description TEXT,
    tags TEXT,
    channel_id TEXT,
    channel_title TEXT,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    comment_count INTEGER DEFAULT 0,
    seo_score INTEGER,
    analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Sponsor segments
  CREATE TABLE IF NOT EXISTS sponsors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT NOT NULL,
    category TEXT NOT NULL,
    start_time REAL NOT NULL,
    end_time REAL NOT NULL,
    votes INTEGER DEFAULT 0,
    locked INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Recommendations from OtherTube
  CREATE TABLE IF NOT EXISTS recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    video_id TEXT NOT NULL,
    recommended_by_user_id INTEGER,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (recommended_by_user_id) REFERENCES users(id)
  );

  -- Channel members
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    member_name TEXT,
    member_email TEXT,
    membership_level TEXT,
    joined_at DATETIME,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Video summaries
  CREATE TABLE IF NOT EXISTS summaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT UNIQUE NOT NULL,
    summary_text TEXT,
    key_points TEXT,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- DeArrow titles
  CREATE TABLE IF NOT EXISTS dearrow_titles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT NOT NULL,
    original_title TEXT,
    community_title TEXT,
    votes INTEGER DEFAULT 0,
    is_selected INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- User preferences
  CREATE TABLE IF NOT EXISTS preferences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    setting_key TEXT NOT NULL,
    setting_value TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(user_id, setting_key)
  );

  -- Create indexes
  CREATE INDEX IF NOT EXISTS idx_videos_video_id ON videos(video_id);
  CREATE INDEX IF NOT EXISTS idx_sponsors_video_id ON sponsors(video_id);
  CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON recommendations(user_id);
  CREATE INDEX IF NOT EXISTS idx_members_channel_id ON members(channel_id);
  CREATE INDEX IF NOT EXISTS idx_summaries_video_id ON summaries(video_id);
`);

module.exports = db;
