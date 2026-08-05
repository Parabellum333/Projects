require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'instagram.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database tables
function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      instagram_id TEXT UNIQUE,
      username TEXT,
      full_name TEXT,
      profile_picture_url TEXT,
      access_token TEXT,
      refresh_token TEXT,
      token_expires_at DATETIME,
      is_business_account BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Posts table for content scheduler
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      media_type TEXT CHECK(media_type IN ('IMAGE', 'VIDEO', 'CAROUSEL', 'STORY', 'REEL')),
      media_url TEXT,
      caption TEXT,
      location_id TEXT,
      scheduled_time DATETIME,
      status TEXT CHECK(status IN ('draft', 'scheduled', 'published', 'failed')) DEFAULT 'draft',
      instagram_media_id TEXT,
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Leads table for comment-to-DM capture
  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      instagram_user_id TEXT,
      username TEXT,
      full_name TEXT,
      profile_picture_url TEXT,
      source TEXT CHECK(source IN ('comment', 'story_reply', 'dm', 'mention')),
      media_id TEXT,
      comment_text TEXT,
      dm_sent BOOLEAN DEFAULT 0,
      dm_content TEXT,
      status TEXT CHECK(status IN ('new', 'contacted', 'qualified', 'converted', 'lost')) DEFAULT 'new',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Followers tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS followers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      instagram_user_id TEXT,
      username TEXT,
      full_name TEXT,
      profile_picture_url TEXT,
      is_following BOOLEAN DEFAULT 1,
      followed_at DATETIME,
      unfollowed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, instagram_user_id)
    )
  `);

  // Follower snapshots for analytics
  db.exec(`
    CREATE TABLE IF NOT EXISTS follower_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      followers_count INTEGER,
      following_count INTEGER,
      media_count INTEGER,
      snapshot_date DATE DEFAULT (date('now')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Story templates table
  db.exec(`
    CREATE TABLE IF NOT EXISTS story_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      background_color TEXT DEFAULT '#000000',
      background_image_url TEXT,
      text_content TEXT,
      font_family TEXT DEFAULT 'Arial',
      font_size INTEGER DEFAULT 24,
      text_color TEXT DEFAULT '#FFFFFF',
      text_position_x INTEGER DEFAULT 50,
      text_position_y INTEGER DEFAULT 50,
      sticker_elements TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // DM automation rules table
  db.exec(`
    CREATE TABLE IF NOT EXISTS dm_automation_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      trigger_type TEXT CHECK(trigger_type IN ('keyword', 'hashtag', 'mention', 'new_follower', 'story_reply')),
      trigger_value TEXT,
      action_type TEXT CHECK(action_type IN ('send_dm', 'add_lead', 'tag', 'ignore')),
      dm_template TEXT,
      is_active BOOLEAN DEFAULT 1,
      priority INTEGER DEFAULT 0,
      executions_count INTEGER DEFAULT 0,
      last_executed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Welcome DM flows table
  db.exec(`
    CREATE TABLE IF NOT EXISTS welcome_flows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      is_active BOOLEAN DEFAULT 1,
      delay_minutes INTEGER DEFAULT 5,
      message_sequence TEXT,
      conditions TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Hashtag groups table
  db.exec(`
    CREATE TABLE IF NOT EXISTS hashtag_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      hashtags TEXT,
      category TEXT,
      performance_score REAL DEFAULT 0,
      usage_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Analytics reports table
  db.exec(`
    CREATE TABLE IF NOT EXISTS analytics_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      report_type TEXT CHECK(report_type IN ('daily', 'weekly', 'monthly', 'custom')),
      start_date DATE,
      end_date DATE,
      metrics_data TEXT,
      pdf_path TEXT,
      sent_via_email BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Reels projects table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reels_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT,
      source_video_url TEXT,
      output_video_url TEXT,
      trim_start REAL,
      trim_end REAL,
      music_track TEXT,
      music_url TEXT,
      subtitles TEXT,
      effects TEXT,
      status TEXT CHECK(status IN ('processing', 'completed', 'failed')) DEFAULT 'processing',
      progress INTEGER DEFAULT 0,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Comment tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      instagram_comment_id TEXT,
      media_id TEXT,
      from_user_id TEXT,
      from_username TEXT,
      comment_text TEXT,
      timestamp DATETIME,
      replied BOOLEAN DEFAULT 0,
      dm_sent BOOLEAN DEFAULT 0,
      lead_created BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Story replies tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS story_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      instagram_message_id TEXT,
      from_user_id TEXT,
      from_username TEXT,
      story_media_id TEXT,
      reply_text TEXT,
      timestamp DATETIME,
      auto_replied BOOLEAN DEFAULT 0,
      auto_reply_content TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Direct messages log table
  db.exec(`
    CREATE TABLE IF NOT EXISTS dm_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      recipient_id TEXT,
      recipient_username TEXT,
      message_content TEXT,
      media_url TEXT,
      sent_via TEXT CHECK(sent_via IN ('manual', 'automation', 'welcome_flow', 'comment_trigger', 'story_trigger')),
      trigger_rule_id INTEGER,
      status TEXT CHECK(status IN ('sent', 'failed', 'pending')) DEFAULT 'pending',
      error_message TEXT,
      sent_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (trigger_rule_id) REFERENCES dm_automation_rules(id) ON DELETE SET NULL
    )
  `);

  // Settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      setting_key TEXT UNIQUE,
      setting_value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('Database initialized successfully!');
}

module.exports = { db, initializeDatabase };
