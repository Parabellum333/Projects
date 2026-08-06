const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');

class DatabaseManager {
  constructor() {
    this.db = null;
    this.dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/database.sqlite');
  }

  initialize() {
    // Ensure data directory exists
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      logger.info(`Created database directory: ${dataDir}`);
    }

    try {
      this.db = new Database(this.dbPath);
      this.db.pragma('journal_mode = WAL');
      
      this.createTables();
      logger.info('Database initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize database:', error);
      throw error;
    }
  }

  createTables() {
    this.db.exec(`
      -- Users table
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Meetings table
      CREATE TABLE IF NOT EXISTS meetings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT,
        url TEXT,
        platform TEXT,
        start_time DATETIME,
        end_time DATETIME,
        transcript TEXT,
        summary TEXT,
        recording_url TEXT,
        status TEXT DEFAULT 'completed',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- Price tracking table
      CREATE TABLE IF NOT EXISTS price_tracks (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        product_url TEXT NOT NULL,
        current_price REAL,
        target_price REAL,
        currency TEXT DEFAULT 'USD',
        image_url TEXT,
        last_checked DATETIME,
        alert_enabled INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- Price history table
      CREATE TABLE IF NOT EXISTS price_history (
        id TEXT PRIMARY KEY,
        price_track_id TEXT NOT NULL,
        price REAL NOT NULL,
        checked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (price_track_id) REFERENCES price_tracks(id)
      );

      -- Saved tabs/sessions table
      CREATE TABLE IF NOT EXISTS saved_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        tabs_json TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- PDF documents table
      CREATE TABLE IF NOT EXISTS pdf_documents (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        file_path TEXT,
        file_size INTEGER,
        text_content TEXT,
        uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- Chat history table
      CREATE TABLE IF NOT EXISTS chat_history (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        document_id TEXT,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (document_id) REFERENCES pdf_documents(id)
      );

      -- SEO cache table
      CREATE TABLE IF NOT EXISTS seo_cache (
        id TEXT PRIMARY KEY,
        url TEXT UNIQUE NOT NULL,
        domain_authority INTEGER,
        page_authority INTEGER,
        backlinks_count INTEGER,
        keywords TEXT,
        cached_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME
      );

      -- Create indexes
      CREATE INDEX IF NOT EXISTS idx_meetings_user ON meetings(user_id);
      CREATE INDEX IF NOT EXISTS idx_price_tracks_user ON price_tracks(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON saved_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_pdfs_user ON pdf_documents(user_id);
      CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_history(user_id);
      CREATE INDEX IF NOT EXISTS idx_seo_url ON seo_cache(url);
    `);

    logger.info('Database tables created successfully');
  }

  getDb() {
    if (!this.db) {
      this.initialize();
    }
    return this.db;
  }

  close() {
    if (this.db) {
      this.db.close();
      logger.info('Database connection closed');
    }
  }
}

module.exports = new DatabaseManager();
