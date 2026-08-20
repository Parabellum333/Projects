const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const DB_PATH = process.env.DATABASE_PATH || path.join(dataDir, 'instagram_bot.db');

class Database {
  constructor() {
    this.db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('Connected to SQLite database');
        this.initializeTables();
      }
    });
  }

  initializeTables() {
    // Table for tracking followers who received DMs
    this.db.run(`
      CREATE TABLE IF NOT EXISTS dm_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        follower_id TEXT UNIQUE NOT NULL,
        follower_username TEXT,
        message_variant TEXT NOT NULL,
        sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        opened INTEGER DEFAULT 0,
        clicked INTEGER DEFAULT 0
      )
    `, (err) => {
      if (err) console.error('Error creating dm_logs table:', err);
    });

    // Table for A/B test statistics
    this.db.run(`
      CREATE TABLE IF NOT EXISTS ab_test_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        variant TEXT NOT NULL,
        sent_count INTEGER DEFAULT 0,
        opened_count INTEGER DEFAULT 0,
        clicked_count INTEGER DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Error creating ab_test_stats table:', err);
      else this.initializeABTestStats();
    });

    // Table for tracking followers
    this.db.run(`
      CREATE TABLE IF NOT EXISTS followers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        follower_id TEXT UNIQUE NOT NULL,
        follower_username TEXT,
        followed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        dm_sent INTEGER DEFAULT 0
      )
    `, (err) => {
      if (err) console.error('Error creating followers table:', err);
    });
  }

  initializeABTestStats() {
    // Initialize A/B test variants if they don't exist
    this.db.run(`INSERT OR IGNORE INTO ab_test_stats (variant) VALUES ('A')`, (err) => {
      if (err) console.error('Error initializing variant A:', err);
    });
    this.db.run(`INSERT OR IGNORE INTO ab_test_stats (variant) VALUES ('B')`, (err) => {
      if (err) console.error('Error initializing variant B:', err);
    });
  }

  // Check if follower already received DM
  async hasReceivedDM(followerId) {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM dm_logs WHERE follower_id = ?',
        [followerId],
        (err, row) => {
          if (err) reject(err);
          resolve(!!row);
        }
      );
    });
  }

  // Log DM sent
  async logDMSent(followerId, username, variant) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO dm_logs (follower_id, follower_username, message_variant) 
         VALUES (?, ?, ?)`,
        [followerId, username, variant],
        function(err) {
          if (err) reject(err);
          resolve(this.lastID);
        }
      );
    });
  }

  // Update A/B test stats
  async updateABTestStats(variant, field) {
    return new Promise((resolve, reject) => {
      const query = `UPDATE ab_test_stats 
                     SET ${field} = ${field} + 1, 
                         updated_at = CURRENT_TIMESTAMP 
                     WHERE variant = ?`;
      this.db.run(query, [variant], (err) => {
        if (err) reject(err);
        resolve();
      });
    });
  }

  // Get A/B test statistics
  async getABTestStats() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM ab_test_stats', [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
  }

  // Get all DM logs with pagination
  async getDMLogs(page = 1, limit = 50) {
    const offset = (page - 1) * limit;
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM dm_logs ORDER BY sent_at DESC LIMIT ? OFFSET ?',
        [limit, offset],
        (err, rows) => {
          if (err) reject(err);
          resolve(rows);
        }
      );
    });
  }

  // Get total DM count
  async getTotalDMCount() {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT COUNT(*) as count FROM dm_logs', [], (err, row) => {
        if (err) reject(err);
        resolve(row.count);
      });
    });
  }

  // Add/update follower
  async upsertFollower(followerId, username) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO followers (follower_id, follower_username) 
         VALUES (?, ?)
         ON CONFLICT(follower_id) DO UPDATE SET follower_username = excluded.follower_username`,
        [followerId, username],
        function(err) {
          if (err) reject(err);
          resolve(this.lastID);
        }
      );
    });
  }

  // Mark follower as DM sent
  async markFollowerDMSent(followerId) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE followers SET dm_sent = 1 WHERE follower_id = ?',
        [followerId],
        (err) => {
          if (err) reject(err);
          resolve();
        }
      );
    });
  }

  // Get followers without DM
  async getFollowersWithoutDM() {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM followers WHERE dm_sent = 0',
        [],
        (err, rows) => {
          if (err) reject(err);
          resolve(rows);
        }
      );
    });
  }

  // Get dashboard statistics
  async getDashboardStats() {
    return new Promise((resolve, reject) => {
      const queries = {
        totalDMs: 'SELECT COUNT(*) as count FROM dm_logs',
        totalFollowers: 'SELECT COUNT(*) as count FROM followers',
        variantStats: 'SELECT * FROM ab_test_stats',
        recentDMs: 'SELECT * FROM dm_logs ORDER BY sent_at DESC LIMIT 10'
      };

      const results = {};
      let completed = 0;
      const total = Object.keys(queries).length;

      Object.entries(queries).forEach(([key, query]) => {
        this.db.all(query, [], (err, rows) => {
          if (err) {
            reject(err);
            return;
          }
          results[key] = key === 'totalDMs' || key === 'totalFollowers' ? rows[0].count : rows;
          completed++;
          if (completed === total) resolve(results);
        });
      });
    });
  }

  close() {
    this.db.close((err) => {
      if (err) console.error('Error closing database:', err);
    });
  }
}

module.exports = new Database();
