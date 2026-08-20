const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.initializeTables();
  }

  initializeTables() {
    // Tabelul pentru extensii
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS extensions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        users INTEGER NOT NULL,
        lastUpdated TEXT NOT NULL,
        category TEXT,
        rating REAL,
        estimatedRevenue REAL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabelul pentru scanări
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        startTime DATETIME DEFAULT CURRENT_TIMESTAMP,
        endTime DATETIME,
        extensionsFound INTEGER DEFAULT 0,
        status TEXT DEFAULT 'running'
      )
    `);

    // Indexuri pentru performanță
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_extensions_users ON extensions(users);
      CREATE INDEX IF NOT EXISTS idx_extensions_lastUpdated ON extensions(lastUpdated);
      CREATE INDEX IF NOT EXISTS idx_extensions_category ON extensions(category);
      CREATE INDEX IF NOT EXISTS idx_extensions_estimatedRevenue ON extensions(estimatedRevenue);
    `);
  }

  // Salvează sau actualizează o extensie
  saveExtension(extension) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO extensions (id, name, users, lastUpdated, category, rating, estimatedRevenue, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    
    stmt.run(
      extension.id,
      extension.name,
      extension.users,
      extension.lastUpdated,
      extension.category,
      extension.rating,
      extension.estimatedRevenue
    );
  }

  // Salvează multiple extensii
  saveExtensions(extensions) {
    const transaction = this.db.transaction((exts) => {
      for (const ext of exts) {
        this.saveExtension(ext);
      }
    });
    
    transaction(extensions);
  }

  // Obține toate extensiile expirate (nu au fost actualizate de peste 2 ani)
  getExpiredExtensions(monthsThreshold = 24) {
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - monthsThreshold);
    const cutoffDateStr = cutoffDate.toISOString().split('T')[0];

    const stmt = this.db.prepare(`
      SELECT * FROM extensions
      WHERE lastUpdated < ?
      ORDER BY estimatedRevenue DESC, users DESC
    `);

    return stmt.all(cutoffDateStr);
  }

  // Obține top extensii după venit estimat
  getTopExtensions(limit = 10) {
    const stmt = this.db.prepare(`
      SELECT * FROM extensions
      ORDER BY estimatedRevenue DESC
      LIMIT ?
    `);

    return stmt.all(limit);
  }

  // Obține statistici generale
  getStats() {
    const statsStmt = this.db.prepare(`
      SELECT 
        COUNT(*) as totalExtensions,
        SUM(users) as totalUsers,
        AVG(rating) as avgRating,
        SUM(estimatedRevenue) as totalEstimatedRevenue,
        MAX(estimatedRevenue) as maxRevenue,
        MIN(estimatedRevenue) as minRevenue
      FROM extensions
    `);

    return statsStmt.get();
  }

  // Obține extensii pe categorii
  getExtensionsByCategory() {
    const stmt = this.db.prepare(`
      SELECT 
        category,
        COUNT(*) as count,
        AVG(users) as avgUsers,
        AVG(estimatedRevenue) as avgRevenue
      FROM extensions
      GROUP BY category
      ORDER BY count DESC
    `);

    return stmt.all();
  }

  // Înregistrează o scanare
  startScan() {
    const stmt = this.db.prepare(`
      INSERT INTO scans (startTime, status)
      VALUES (CURRENT_TIMESTAMP, 'running')
    `);
    
    const result = stmt.run();
    return result.lastInsertRowid;
  }

  // Finalizează o scanare
  endScan(scanId, extensionsFound) {
    const stmt = this.db.prepare(`
      UPDATE scans
      SET endTime = CURRENT_TIMESTAMP,
          extensionsFound = ?,
          status = 'completed'
      WHERE id = ?
    `);
    
    stmt.run(extensionsFound, scanId);
  }

  // Șterge toate extensiile
  clearExtensions() {
    this.db.exec('DELETE FROM extensions');
  }

  // Obține istoricul scanărilor
  getScanHistory(limit = 10) {
    const stmt = this.db.prepare(`
      SELECT * FROM scans
      ORDER BY startTime DESC
      LIMIT ?
    `);

    return stmt.all(limit);
  }

  close() {
    this.db.close();
  }
}

module.exports = DatabaseService;
