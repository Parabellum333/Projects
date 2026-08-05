const Database = require('better-sqlite3');
const path = require('path');
const config = require('../config');

class DatabaseService {
  constructor() {
    this.db = new Database(config.database.path);
    this.db.pragma('journal_mode = WAL');
    this.initializeTables();
  }

  initializeTables() {
    // Users table for authentication
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tiktok_user_id TEXT UNIQUE,
        username TEXT,
        display_name TEXT,
        avatar_url TEXT,
        access_token TEXT,
        refresh_token TEXT,
        token_expires_at INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Products table for TikTok Shop Product Research
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id TEXT UNIQUE,
        name TEXT NOT NULL,
        description TEXT,
        price REAL,
        currency TEXT DEFAULT 'USD',
        gmv REAL DEFAULT 0,
        conversion_rate REAL DEFAULT 0,
        sales_count INTEGER DEFAULT 0,
        views_count INTEGER DEFAULT 0,
        likes_count INTEGER DEFAULT 0,
        category TEXT,
        shop_name TEXT,
        image_url TEXT,
        product_url TEXT,
        is_trending BOOLEAN DEFAULT 0,
        trend_score REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Campaigns table for Auto Like & Comment Bot
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        name TEXT NOT NULL,
        type TEXT CHECK(type IN ('like', 'comment', 'both')),
        target_hashtags TEXT,
        target_keywords TEXT,
        comment_templates TEXT,
        max_likes_per_hour INTEGER DEFAULT 60,
        max_comments_per_hour INTEGER DEFAULT 30,
        is_active BOOLEAN DEFAULT 1,
        started_at DATETIME,
        ended_at DATETIME,
        total_likes INTEGER DEFAULT 0,
        total_comments INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Video projects for Content Repurposer
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS video_projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        original_video_path TEXT,
        status TEXT CHECK(status IN ('pending', 'processing', 'completed', 'failed')),
        clips_generated INTEGER DEFAULT 0,
        subtitles_enabled BOOLEAN DEFAULT 1,
        clip_duration INTEGER DEFAULT 60,
        output_format TEXT DEFAULT 'mp4',
        progress REAL DEFAULT 0,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Generated clips from Content Repurposer
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS video_clips (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER,
        clip_path TEXT,
        subtitle_path TEXT,
        start_time REAL,
        end_time REAL,
        duration REAL,
        thumbnail_path TEXT,
        title TEXT,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES video_projects(id)
      )
    `);

    // Live sessions for TikTok Live Interactive
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS live_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        live_id TEXT UNIQUE,
        title TEXT,
        viewer_count INTEGER DEFAULT 0,
        like_count INTEGER DEFAULT 0,
        comment_count INTEGER DEFAULT 0,
        gift_count INTEGER DEFAULT 0,
        total_diamonds REAL DEFAULT 0,
        overlay_type TEXT,
        game_enabled BOOLEAN DEFAULT 0,
        poll_enabled BOOLEAN DEFAULT 0,
        donation_goal REAL DEFAULT 0,
        current_donations REAL DEFAULT 0,
        is_active BOOLEAN DEFAULT 0,
        started_at DATETIME,
        ended_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Polls for Live Interactive
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS live_polls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER,
        question TEXT NOT NULL,
        options TEXT,
        votes TEXT,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES live_sessions(id)
      )
    `);

    // Ads table for Ad Spy
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ad_id TEXT UNIQUE,
        advertiser_name TEXT,
        advertiser_id TEXT,
        video_url TEXT,
        thumbnail_url TEXT,
        description TEXT,
        call_to_action TEXT,
        landing_page_url TEXT,
        impressions INTEGER DEFAULT 0,
        likes_count INTEGER DEFAULT 0,
        comments_count INTEGER DEFAULT 0,
        shares_count INTEGER DEFAULT 0,
        engagement_rate REAL DEFAULT 0,
        first_seen DATETIME,
        last_seen DATETIME,
        is_active BOOLEAN DEFAULT 1,
        category TEXT,
        collected_by_extension BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Scheduled posts for Scheduler & Analytics
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scheduled_posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        video_path TEXT,
        caption TEXT,
        hashtags TEXT,
        scheduled_time DATETIME,
        status TEXT CHECK(status IN ('scheduled', 'posted', 'failed', 'cancelled')),
        post_id TEXT,
        posted_at DATETIME,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Analytics data
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS analytics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        date DATE,
        metric_type TEXT,
        metric_name TEXT,
        metric_value REAL,
        video_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Comment to DM automation
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS dm_automations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        trigger_keyword TEXT,
        trigger_comment_pattern TEXT,
        dm_message_template TEXT,
        is_active BOOLEAN DEFAULT 1,
        processed_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Processed DM records
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS dm_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        automation_id INTEGER,
        comment_id TEXT,
        commenter_username TEXT,
        trigger_matched TEXT,
        dm_sent BOOLEAN DEFAULT 0,
        dm_error TEXT,
        processed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (automation_id) REFERENCES dm_automations(id)
      )
    `);

    // Affiliate videos for TikTok Shop
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS affiliate_videos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        product_id INTEGER,
        video_script TEXT,
        video_path TEXT,
        thumbnail_path TEXT,
        status TEXT CHECK(status IN ('draft', 'rendering', 'completed', 'failed')),
        voiceover_enabled BOOLEAN DEFAULT 1,
        music_track TEXT,
        duration REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    // Trends table for Trend Alerts
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS trends (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trend_type TEXT CHECK(trend_type IN ('sound', 'hashtag', 'effect', 'challenge')),
        name TEXT NOT NULL,
        description TEXT,
        usage_count INTEGER DEFAULT 0,
        growth_rate REAL DEFAULT 0,
        virality_score REAL DEFAULT 0,
        is_alerted BOOLEAN DEFAULT 0,
        first_detected DATETIME,
        peak_date DATETIME,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Trend alerts history
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS trend_alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trend_id INTEGER,
        user_id INTEGER,
        alert_type TEXT,
        message TEXT,
        is_read BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (trend_id) REFERENCES trends(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Follower analytics
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS followers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        follower_count INTEGER,
        following_count INTEGER,
        likes_count INTEGER,
        video_count INTEGER,
        growth_rate REAL DEFAULT 0,
        snapshot_date DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Follower demographics
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS follower_demographics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        country TEXT,
        age_range TEXT,
        gender TEXT,
        percentage REAL,
        snapshot_date DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Top content tracking
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS top_content (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        video_id TEXT,
        video_description TEXT,
        views_count INTEGER,
        likes_count INTEGER,
        comments_count INTEGER,
        shares_count INTEGER,
        engagement_rate REAL,
        posted_date DATE,
        performance_score REAL,
        snapshot_date DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // API usage tracking
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS api_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        endpoint TEXT,
        requests_count INTEGER DEFAULT 1,
        last_used DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    console.log('Database tables initialized successfully');
  }

  getDb() {
    return this.db;
  }

  close() {
    this.db.close();
  }
}

module.exports = new DatabaseService();
