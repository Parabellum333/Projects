const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initializeTables();
  }

  initializeTables() {
    // Users table (for admin only, regular users are anonymous)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Recommendations table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS recommendations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        video_id TEXT NOT NULL,
        video_title TEXT NOT NULL,
        video_url TEXT NOT NULL,
        thumbnail_url TEXT,
        description TEXT,
        submitter_ip TEXT,
        votes INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_active INTEGER DEFAULT 1
      )
    `);

    // Votes table (to prevent duplicate voting from same IP)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS votes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recommendation_id INTEGER NOT NULL,
        voter_ip TEXT NOT NULL,
        vote_type INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (recommendation_id) REFERENCES recommendations(id),
        UNIQUE(recommendation_id, voter_ip)
      )
    `);

    // Analytics table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS analytics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        recommendation_id INTEGER,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_recommendations_votes ON recommendations(votes DESC);
      CREATE INDEX IF NOT EXISTS idx_recommendations_created ON recommendations(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_votes_recommendation ON votes(recommendation_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics(event_type);
    `);
  }

  // User operations
  createUser(email, passwordHash, role = 'user') {
    const stmt = this.db.prepare(`
      INSERT INTO users (email, password_hash, role)
      VALUES (?, ?, ?)
    `);
    return stmt.run(email, passwordHash, role);
  }

  getUserByEmail(email) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email);
  }

  // Recommendation operations
  addRecommendation(videoId, title, url, thumbnail, description, submitterIp) {
    const stmt = this.db.prepare(`
      INSERT INTO recommendations (video_id, video_title, video_url, thumbnail_url, description, submitter_ip)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(videoId, title, url, thumbnail, description, submitterIp);
  }

  getRandomRecommendations(limit = 10) {
    const stmt = this.db.prepare(`
      SELECT * FROM recommendations 
      WHERE is_active = 1 
      ORDER BY RANDOM() 
      LIMIT ?
    `);
    return stmt.all(limit);
  }

  getTopRecommendations(limit = 10) {
    const stmt = this.db.prepare(`
      SELECT * FROM recommendations 
      WHERE is_active = 1 
      ORDER BY votes DESC, created_at DESC 
      LIMIT ?
    `);
    return stmt.all(limit);
  }

  getRecommendationById(id) {
    const stmt = this.db.prepare('SELECT * FROM recommendations WHERE id = ?');
    return stmt.get(id);
  }

  getAllRecommendations(page = 1, perPage = 20) {
    const offset = (page - 1) * perPage;
    const stmt = this.db.prepare(`
      SELECT * FROM recommendations 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `);
    return stmt.all(perPage, offset);
  }

  getTotalRecommendationsCount() {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM recommendations');
    return stmt.get().count;
  }

  // Vote operations
  addVote(recommendationId, voterIp, voteType) {
    // Check if user already voted
    const existingVote = this.db.prepare(`
      SELECT * FROM votes WHERE recommendation_id = ? AND voter_ip = ?
    `).get(recommendationId, voterIp);

    if (existingVote) {
      return { success: false, message: 'Already voted' };
    }

    // Add vote
    const voteStmt = this.db.prepare(`
      INSERT INTO votes (recommendation_id, voter_ip, vote_type)
      VALUES (?, ?, ?)
    `);
    voteStmt.run(recommendationId, voterIp, voteType);

    // Update recommendation votes
    const updateStmt = this.db.prepare(`
      UPDATE recommendations SET votes = votes + ? WHERE id = ?
    `);
    updateStmt.run(voteType, recommendationId);

    return { success: true };
  }

  // Analytics operations
  logEvent(eventType, recommendationId = null, metadata = null) {
    const stmt = this.db.prepare(`
      INSERT INTO analytics (event_type, recommendation_id, metadata)
      VALUES (?, ?, ?)
    `);
    return stmt.run(eventType, recommendationId, metadata ? JSON.stringify(metadata) : null);
  }

  getAnalytics(startDate, endDate) {
    const stmt = this.db.prepare(`
      SELECT 
        event_type,
        COUNT(*) as count,
        DATE(created_at) as date
      FROM analytics 
      WHERE created_at BETWEEN ? AND ?
      GROUP BY event_type, DATE(created_at)
      ORDER BY date DESC
    `);
    return stmt.all(startDate, endDate);
  }

  getDashboardStats() {
    const totalRecommendations = this.db.prepare('SELECT COUNT(*) as count FROM recommendations').get().count;
    const activeRecommendations = this.db.prepare('SELECT COUNT(*) as count FROM recommendations WHERE is_active = 1').get().count;
    const totalVotes = this.db.prepare('SELECT COUNT(*) as count FROM votes').get().count;
    const totalEvents = this.db.prepare('SELECT COUNT(*) as count FROM analytics').get().count;

    const topVideos = this.db.prepare(`
      SELECT video_title, votes, created_at 
      FROM recommendations 
      WHERE is_active = 1 
      ORDER BY votes DESC 
      LIMIT 10
    `).all();

    const recentActivity = this.db.prepare(`
      SELECT event_type, created_at 
      FROM analytics 
      ORDER BY created_at DESC 
      LIMIT 20
    `).all();

    return {
      totalRecommendations,
      activeRecommendations,
      totalVotes,
      totalEvents,
      topVideos,
      recentActivity
    };
  }

  // Admin operations
  deactivateRecommendation(id) {
    const stmt = this.db.prepare('UPDATE recommendations SET is_active = 0 WHERE id = ?');
    return stmt.run(id);
  }

  close() {
    this.db.close();
  }
}

module.exports = DatabaseService;
