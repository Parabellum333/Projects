const Database = require('better-sqlite3');
const config = require('../config/config');

class DatabaseService {
  constructor() {
    this.db = new Database(config.database.path);
    this.initializeTables();
  }

  initializeTables() {
    // Create posts table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject TEXT NOT NULL,
        platform TEXT NOT NULL,
        content TEXT NOT NULL,
        hashtags TEXT,
        image_url TEXT,
        image_prompt TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create generations table (to track generation requests)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS generations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject TEXT NOT NULL,
        platforms TEXT NOT NULL,
        status TEXT DEFAULT 'completed',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized successfully');
  }

  // Post operations
  createPost(postData) {
    const stmt = this.db.prepare(`
      INSERT INTO posts (subject, platform, content, hashtags, image_url, image_prompt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      postData.subject,
      postData.platform,
      postData.content,
      postData.hashtags || null,
      postData.imageUrl || null,
      postData.imagePrompt || null
    );
  }

  getPostsByGeneration(generationId) {
    const stmt = this.db.prepare('SELECT * FROM posts WHERE id >= ? ORDER BY created_at DESC');
    return stmt.all(generationId);
  }

  getAllPosts(limit = 50) {
    const stmt = this.db.prepare('SELECT * FROM posts ORDER BY created_at DESC LIMIT ?');
    return stmt.all(limit);
  }

  getPostById(id) {
    const stmt = this.db.prepare('SELECT * FROM posts WHERE id = ?');
    return stmt.get(id);
  }

  deletePost(id) {
    const stmt = this.db.prepare('DELETE FROM posts WHERE id = ?');
    return stmt.run(id);
  }

  // Generation operations
  createGeneration(generationData) {
    const stmt = this.db.prepare(`
      INSERT INTO generations (subject, platforms, status)
      VALUES (?, ?, ?)
    `);
    return stmt.run(
      generationData.subject,
      generationData.platforms,
      generationData.status || 'completed'
    );
  }

  getAllGenerations(limit = 50) {
    const stmt = this.db.prepare('SELECT * FROM generations ORDER BY created_at DESC LIMIT ?');
    return stmt.all(limit);
  }

  close() {
    this.db.close();
  }
}

module.exports = new DatabaseService();
