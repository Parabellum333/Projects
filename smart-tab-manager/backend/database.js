const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class DB {
  constructor() {
    this.db = null;
    this.dbPath = process.env.DATABASE_PATH || './data/tabs.db';
  }

  initialize() {
    // Ensure data directory exists
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new Database(this.dbPath);
    
    // Create tables
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS suspend_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT NOT NULL,
        title TEXT,
        domain TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        memory_saved INTEGER DEFAULT 50
      );

      CREATE TABLE IF NOT EXISTS tab_patterns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        domain TEXT NOT NULL UNIQUE,
        visit_count INTEGER DEFAULT 0,
        keep_active_count INTEGER DEFAULT 0,
        suspend_count INTEGER DEFAULT 0,
        avg_session_duration INTEGER DEFAULT 0,
        last_visited INTEGER,
        created_at INTEGER DEFAULT (strftime('%s', 'now')),
        updated_at INTEGER DEFAULT (strftime('%s', 'now'))
      );

      CREATE TABLE IF NOT EXISTS ai_recommendations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        domain TEXT NOT NULL,
        url TEXT,
        title TEXT,
        recommendation TEXT,
        confidence REAL,
        reason TEXT,
        timestamp INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_suspend_domain ON suspend_events(domain);
      CREATE INDEX IF NOT EXISTS idx_suspend_timestamp ON suspend_events(timestamp);
      CREATE INDEX IF NOT EXISTS idx_patterns_domain ON tab_patterns(domain);
      CREATE INDEX IF NOT EXISTS idx_ai_domain ON ai_recommendations(domain);
    `);

    console.log('📊 Database initialized at:', this.dbPath);
  }

  logSuspendEvent({ url, title, domain, timestamp }) {
    if (!this.db) return;

    const stmt = this.db.prepare(`
      INSERT INTO suspend_events (url, title, domain, timestamp)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(url, title, domain, timestamp);

    // Update tab patterns
    this.updateTabPattern(domain, 'suspend');
  }

  updateTabPattern(domain, action) {
    if (!this.db) return;

    const now = Date.now();

    // Check if pattern exists
    const existing = this.db.prepare(`
      SELECT * FROM tab_patterns WHERE domain = ?
    `).get(domain);

    if (existing) {
      this.db.prepare(`
        UPDATE tab_patterns 
        SET visit_count = visit_count + 1,
            ${action}_count = ${action}_count + 1,
            last_visited = ?,
            updated_at = ?
        WHERE domain = ?
      `).run(now, now, domain);
    } else {
      this.db.prepare(`
        INSERT INTO tab_patterns (domain, visit_count, keep_active_count, suspend_count, last_visited)
        VALUES (?, 1, ?, ?, ?)
      `).run(domain, action === 'keep_active' ? 1 : 0, action === 'suspend' ? 1 : 0, now);
    }
  }

  logAIRecommendation({ domain, url, title, recommendation, confidence, reason }) {
    if (!this.db) return;

    const stmt = this.db.prepare(`
      INSERT INTO ai_recommendations (domain, url, title, recommendation, confidence, reason, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(domain, url, title, recommendation, confidence, reason, Date.now());
  }

  getStats() {
    if (!this.db) {
      return {
        totalSuspensions: 0,
        totalMemorySaved: 0,
        uniqueDomains: 0,
        topSuspendedDomains: [],
        recommendationsCount: 0
      };
    }

    const totalSuspensions = this.db.prepare(`
      SELECT COUNT(*) as count FROM suspend_events
    `).get().count;

    const totalMemorySaved = this.db.prepare(`
      SELECT COALESCE(SUM(memory_saved), 0) as total FROM suspend_events
    `).get().total;

    const uniqueDomains = this.db.prepare(`
      SELECT COUNT(DISTINCT domain) as count FROM suspend_events
    `).get().count;

    const topSuspendedDomains = this.db.prepare(`
      SELECT domain, COUNT(*) as suspension_count
      FROM suspend_events
      GROUP BY domain
      ORDER BY suspension_count DESC
      LIMIT 10
    `).all();

    const recommendationsCount = this.db.prepare(`
      SELECT COUNT(*) as count FROM ai_recommendations
    `).get().count;

    return {
      totalSuspensions,
      totalMemorySaved,
      uniqueDomains,
      topSuspendedDomains,
      recommendationsCount
    };
  }

  getTabPatterns(limit = 20) {
    if (!this.db) return [];

    return this.db.prepare(`
      SELECT * FROM tab_patterns
      ORDER BY visit_count DESC
      LIMIT ?
    `).all(limit);
  }

  close() {
    if (this.db) {
      this.db.close();
      console.log('📊 Database closed');
    }
  }
}

module.exports = DB;
