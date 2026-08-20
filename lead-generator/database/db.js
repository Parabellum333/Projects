const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '..', 'database', 'leads.db');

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
    const createLeadsTable = `
      CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        company TEXT,
        position TEXT,
        email TEXT,
        phone TEXT,
        linkedin_url TEXT,
        twitter_handle TEXT,
        website TEXT,
        source TEXT,
        message TEXT,
        status TEXT DEFAULT 'new',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createScansTable = `
      CREATE TABLE IF NOT EXISTS scans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source TEXT,
        query TEXT,
        results_count INTEGER,
        status TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createStatsTable = `
      CREATE TABLE IF NOT EXISTS stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        metric_name TEXT,
        metric_value INTEGER,
        recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    this.db.run(createLeadsTable, (err) => {
      if (err) console.error('Error creating leads table:', err);
    });

    this.db.run(createScansTable, (err) => {
      if (err) console.error('Error creating scans table:', err);
    });

    this.db.run(createStatsTable, (err) => {
      if (err) console.error('Error creating stats table:', err);
    });
  }

  // Leads operations
  addLead(leadData, callback) {
    const { name, company, position, email, phone, linkedin_url, twitter_handle, website, source, message } = leadData;
    const sql = `
      INSERT INTO leads (name, company, position, email, phone, linkedin_url, twitter_handle, website, source, message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    this.db.run(sql, [name, company, position, email, phone, linkedin_url, twitter_handle, website, source, message], function(err) {
      callback(err, this.lastID);
    });
  }

  getAllLeads(callback) {
    this.db.all('SELECT * FROM leads ORDER BY created_at DESC', callback);
  }

  getLeadById(id, callback) {
    this.db.get('SELECT * FROM leads WHERE id = ?', [id], callback);
  }

  updateLeadStatus(id, status, callback) {
    this.db.run('UPDATE leads SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, id], callback);
  }

  deleteLead(id, callback) {
    this.db.run('DELETE FROM leads WHERE id = ?', [id], callback);
  }

  searchLeads(query, callback) {
    const searchQuery = `%${query}%`;
    const sql = `
      SELECT * FROM leads 
      WHERE name LIKE ? OR company LIKE ? OR position LIKE ? OR email LIKE ?
      ORDER BY created_at DESC
    `;
    this.db.all(sql, [searchQuery, searchQuery, searchQuery, searchQuery], callback);
  }

  // Scans operations
  addScan(scanData, callback) {
    const { source, query, results_count, status } = scanData;
    const sql = 'INSERT INTO scans (source, query, results_count, status) VALUES (?, ?, ?, ?)';
    this.db.run(sql, [source, query, results_count, status], function(err) {
      callback(err, this.lastID);
    });
  }

  getRecentScans(limit, callback) {
    this.db.all('SELECT * FROM scans ORDER BY created_at DESC LIMIT ?', [limit], callback);
  }

  // Stats operations
  getDashboardStats(callback) {
    const stats = {};
    
    // Total leads
    this.db.get('SELECT COUNT(*) as count FROM leads', (err, row) => {
      if (err) return callback(err);
      stats.totalLeads = row.count;
      
      // New leads
      this.db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'new'", (err, row) => {
        if (err) return callback(err);
        stats.newLeads = row.count;
        
        // Contacted leads
        this.db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'contacted'", (err, row) => {
          if (err) return callback(err);
          stats.contactedLeads = row.count;
          
          // Converted leads
          this.db.get("SELECT COUNT(*) as count FROM leads WHERE status = 'converted'", (err, row) => {
            if (err) return callback(err);
            stats.convertedLeads = row.count;
            
            // Total scans
            this.db.get('SELECT COUNT(*) as count FROM scans', (err, row) => {
              if (err) return callback(err);
              stats.totalScans = row.count;
              
              // Leads by source
              this.db.all('SELECT source, COUNT(*) as count FROM leads GROUP BY source', (err, rows) => {
                if (err) return callback(err);
                stats.leadsBySource = rows;
                
                // Recent leads (last 7 days)
                this.db.get(`
                  SELECT COUNT(*) as count FROM leads 
                  WHERE created_at >= datetime('now', '-7 days')
                `, (err, row) => {
                  if (err) return callback(err);
                  stats.recentLeads = row.count;
                  
                  callback(null, stats);
                });
              });
            });
          });
        });
      });
    });
  }

  close(callback) {
    this.db.close(callback);
  }
}

module.exports = new Database();
