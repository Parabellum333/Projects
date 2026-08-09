const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor() {
    const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/instagram_scheduler.db');
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initializeTables();
  }

  initializeTables() {
    // Users table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        instagram_user_id TEXT,
        instagram_username TEXT,
        access_token TEXT,
        token_expires_at INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Posts table (feed posts)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        image_url TEXT NOT NULL,
        caption TEXT,
        scheduled_at DATETIME NOT NULL,
        status TEXT DEFAULT 'scheduled',
        instagram_media_id TEXT,
        instagram_permalink TEXT,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Stories table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS stories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        image_url TEXT NOT NULL,
        stickers TEXT,
        scheduled_at DATETIME NOT NULL,
        status TEXT DEFAULT 'scheduled',
        instagram_media_id TEXT,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Notifications table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        post_id INTEGER,
        story_id INTEGER,
        type TEXT NOT NULL,
        message TEXT NOT NULL,
        sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE SET NULL,
        FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE SET NULL
      )
    `);

    // Create indexes for better performance
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_posts_scheduled_at ON posts(scheduled_at);
      CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
      CREATE INDEX IF NOT EXISTS idx_stories_scheduled_at ON stories(scheduled_at);
      CREATE INDEX IF NOT EXISTS idx_stories_status ON stories(status);
      CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    `);
  }

  // User operations
  createUser(email, password) {
    const stmt = this.db.prepare(`
      INSERT INTO users (email, password) VALUES (?, ?)
    `);
    return stmt.run(email, password);
  }

  getUserByEmail(email) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  getUserById(id) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  }

  updateUserInstagramData(userId, instagramUserId, username, accessToken, expiresAt) {
    const stmt = this.db.prepare(`
      UPDATE users 
      SET instagram_user_id = ?, instagram_username = ?, access_token = ?, token_expires_at = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(instagramUserId, username, accessToken, expiresAt, userId);
  }

  // Post operations
  createPost(userId, imageUrl, caption, scheduledAt) {
    const stmt = this.db.prepare(`
      INSERT INTO posts (user_id, image_url, caption, scheduled_at) VALUES (?, ?, ?, ?)
    `);
    return stmt.run(userId, imageUrl, caption, scheduledAt);
  }

  getPostsByUser(userId, limit = 50, offset = 0) {
    const stmt = this.db.prepare(`
      SELECT * FROM posts 
      WHERE user_id = ? 
      ORDER BY scheduled_at DESC 
      LIMIT ? OFFSET ?
    `);
    return stmt.all(userId, limit, offset);
  }

  getPostById(id) {
    const stmt = this.db.prepare('SELECT * FROM posts WHERE id = ?');
    return stmt.get(id);
  }

  updatePostStatus(id, status, instagramMediaId = null, permalink = null, errorMessage = null) {
    const stmt = this.db.prepare(`
      UPDATE posts 
      SET status = ?, instagram_media_id = ?, instagram_permalink = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(status, instagramMediaId, permalink, errorMessage, id);
  }

  getScheduledPosts() {
    const stmt = this.db.prepare(`
      SELECT * FROM posts 
      WHERE status = 'scheduled' AND scheduled_at <= datetime('now')
      ORDER BY scheduled_at ASC
    `);
    return stmt.all();
  }

  // Story operations
  createStory(userId, imageUrl, stickers, scheduledAt) {
    const stmt = this.db.prepare(`
      INSERT INTO stories (user_id, image_url, stickers, scheduled_at) VALUES (?, ?, ?, ?)
    `);
    return stmt.run(userId, imageUrl, JSON.stringify(stickers), scheduledAt);
  }

  getStoriesByUser(userId, limit = 50, offset = 0) {
    const stmt = this.db.prepare(`
      SELECT * FROM stories 
      WHERE user_id = ? 
      ORDER BY scheduled_at DESC 
      LIMIT ? OFFSET ?
    `);
    return stmt.all(userId, limit, offset);
  }

  getStoryById(id) {
    const stmt = this.db.prepare('SELECT * FROM stories WHERE id = ?');
    return stmt.get(id);
  }

  updateStoryStatus(id, status, instagramMediaId = null, errorMessage = null) {
    const stmt = this.db.prepare(`
      UPDATE stories 
      SET status = ?, instagram_media_id = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(status, instagramMediaId, errorMessage, id);
  }

  getScheduledStories() {
    const stmt = this.db.prepare(`
      SELECT * FROM stories 
      WHERE status = 'scheduled' AND scheduled_at <= datetime('now')
      ORDER BY scheduled_at ASC
    `);
    return stmt.all();
  }

  // Notification operations
  createNotification(userId, postId, storyId, type, message) {
    const stmt = this.db.prepare(`
      INSERT INTO notifications (user_id, post_id, story_id, type, message) VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(userId, postId, storyId, type, message);
  }

  getNotificationsByUser(userId, limit = 20) {
    const stmt = this.db.prepare(`
      SELECT * FROM notifications 
      WHERE user_id = ? 
      ORDER BY sent_at DESC 
      LIMIT ?
    `);
    return stmt.all(userId, limit);
  }

  // Dashboard stats
  getDashboardStats(userId) {
    const totalPosts = this.db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ?').get(userId);
    const scheduledPosts = this.db.prepare("SELECT COUNT(*) as count FROM posts WHERE user_id = ? AND status = 'scheduled'").get(userId);
    const publishedPosts = this.db.prepare("SELECT COUNT(*) as count FROM posts WHERE user_id = ? AND status = 'published'").get(userId);
    const failedPosts = this.db.prepare("SELECT COUNT(*) as count FROM posts WHERE user_id = ? AND status = 'failed'").get(userId);
    
    const totalStories = this.db.prepare('SELECT COUNT(*) as count FROM stories WHERE user_id = ?').get(userId);
    const scheduledStories = this.db.prepare("SELECT COUNT(*) as count FROM stories WHERE user_id = ? AND status = 'scheduled'").get(userId);
    const publishedStories = this.db.prepare("SELECT COUNT(*) as count FROM stories WHERE user_id = ? AND status = 'published'").get(userId);

    return {
      posts: {
        total: totalPosts.count,
        scheduled: scheduledPosts.count,
        published: publishedPosts.count,
        failed: failedPosts.count
      },
      stories: {
        total: totalStories.count,
        scheduled: scheduledStories.count,
        published: publishedStories.count
      }
    };
  }

  close() {
    this.db.close();
  }
}

module.exports = new DatabaseService();
