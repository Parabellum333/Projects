const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.initialize();
  }

  initialize() {
    // Create interactions table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS interactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        instagram_user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        interaction_type TEXT NOT NULL,
        story_id TEXT,
        message TEXT,
        response_sent INTEGER DEFAULT 0,
        response_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        processed_at DATETIME
      )
    `);

    // Create stats table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS daily_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT UNIQUE NOT NULL,
        total_interactions INTEGER DEFAULT 0,
        mentions INTEGER DEFAULT 0,
        replies INTEGER DEFAULT 0,
        responses_sent INTEGER DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create settings table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Initialize default settings
    const defaultSettings = [
      { key: 'auto_response_enabled', value: 'true' },
      { key: 'response_message', value: 'Thanks for mentioning us in your story, {username}! We appreciate your support! 🎉' }
    ];

    const insert = this.db.prepare(`
      INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)
    `);

    defaultSettings.forEach(setting => {
      insert.run(setting.key, setting.value);
    });

    console.log('Database initialized successfully');
  }

  // Interaction methods
  saveInteraction(data) {
    const insert = this.db.prepare(`
      INSERT INTO interactions 
      (instagram_user_id, username, interaction_type, story_id, message, response_sent, response_message, processed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    
    return insert.run(
      data.instagramUserId,
      data.username,
      data.interactionType,
      data.storyId || null,
      data.message || null,
      data.responseSent || 0,
      data.responseMessage || null
    );
  }

  getInteractions(limit = 50, offset = 0) {
    const select = this.db.prepare(`
      SELECT * FROM interactions 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `);
    return select.all(limit, offset);
  }

  getTotalInteractionsCount() {
    const select = this.db.prepare('SELECT COUNT(*) as count FROM interactions');
    return select.get().count;
  }

  // Stats methods
  updateDailyStats(date, type = 'total') {
    const upsert = this.db.prepare(`
      INSERT INTO daily_stats (date, total_interactions, mentions, replies, responses_sent)
      VALUES (?, 1, 0, 0, 0)
      ON CONFLICT(date) DO UPDATE SET
        total_interactions = total_interactions + 1,
        ${type === 'mention' ? 'mentions = mentions + 1,' : ''}
        ${type === 'reply' ? 'replies = replies + 1,' : ''}
        updated_at = CURRENT_TIMESTAMP
    `);
    upsert.run(date);
  }

  incrementResponsesSent(date) {
    const update = this.db.prepare(`
      UPDATE daily_stats 
      SET responses_sent = responses_sent + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE date = ?
    `);
    update.run(date);
  }

  getDailyStats(days = 7) {
    const select = this.db.prepare(`
      SELECT * FROM daily_stats 
      WHERE date >= date('now', '-' || ? || ' days')
      ORDER BY date DESC
    `);
    return select.all(days);
  }

  getOverallStats() {
    const stats = {};
    
    const totalInteractions = this.db.prepare('SELECT COUNT(*) as count FROM interactions').get();
    stats.totalInteractions = totalInteractions.count;
    
    const mentions = this.db.prepare("SELECT COUNT(*) as count FROM interactions WHERE interaction_type = 'mention'").get();
    stats.mentions = mentions.count;
    
    const replies = this.db.prepare("SELECT COUNT(*) as count FROM interactions WHERE interaction_type = 'reply'").get();
    stats.replies = replies.count;
    
    const responsesSent = this.db.prepare('SELECT COUNT(*) as count FROM interactions WHERE response_sent = 1').get();
    stats.responsesSent = responsesSent.count;
    
    const uniqueUsers = this.db.prepare('SELECT COUNT(DISTINCT instagram_user_id) as count FROM interactions').get();
    stats.uniqueUsers = uniqueUsers.count;
    
    return stats;
  }

  // Settings methods
  getSetting(key) {
    const select = this.db.prepare('SELECT value FROM settings WHERE key = ?');
    const result = select.get(key);
    return result ? result.value : null;
  }

  updateSetting(key, value) {
    const update = this.db.prepare(`
      UPDATE settings 
      SET value = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE key = ?
    `);
    return update.run(value, key);
  }

  getAllSettings() {
    const select = this.db.prepare('SELECT key, value FROM settings');
    return select.all();
  }

  close() {
    this.db.close();
  }
}

module.exports = DatabaseService;
