const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor() {
    this.db = null;
    this.initialize();
  }

  static getInstance() {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  initialize() {
    const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'meeting_summarizer.db');
    
    // Ensure data directory exists
    const fs = require('fs');
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    
    // Create tables
    this.createTables();
  }

  createTables() {
    // Summaries table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS summaries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        overview TEXT,
        key_points TEXT,
        decisions TEXT,
        action_items TEXT,
        meeting_tabs TEXT,
        raw_content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Action items table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS action_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        summary_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        assignee TEXT,
        priority TEXT DEFAULT 'medium',
        due_date DATETIME,
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (summary_id) REFERENCES summaries(id) ON DELETE CASCADE
      )
    `);

    // Meeting tabs table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS meeting_tabs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        summary_id INTEGER,
        title TEXT,
        url TEXT,
        tab_type TEXT,
        content_extracted TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (summary_id) REFERENCES summaries(id) ON DELETE CASCADE
      )
    `);

    // Create indexes
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_action_items_summary_id ON action_items(summary_id);
      CREATE INDEX IF NOT EXISTS idx_meeting_tabs_summary_id ON meeting_tabs(summary_id);
      CREATE INDEX IF NOT EXISTS idx_summaries_created_at ON summaries(created_at);
    `);

    console.log('Database tables created successfully');
  }

  // Summary operations
  saveSummary(summaryData) {
    const stmt = this.db.prepare(`
      INSERT INTO summaries (title, overview, key_points, decisions, action_items, meeting_tabs, raw_content)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      summaryData.title || null,
      summaryData.overview || null,
      JSON.stringify(summaryData.keyPoints || []),
      JSON.stringify(summaryData.decisions || []),
      JSON.stringify(summaryData.actionItems || []),
      JSON.stringify(summaryData.meetingTabs || []),
      JSON.stringify(summaryData.rawContent || {})
    );

    return result.lastInsertRowid;
  }

  getAllSummaries() {
    const stmt = this.db.prepare('SELECT * FROM summaries ORDER BY created_at DESC');
    const rows = stmt.all();
    
    return rows.map(row => ({
      ...row,
      keyPoints: JSON.parse(row.key_points || '[]'),
      decisions: JSON.parse(row.decisions || '[]'),
      actionItems: JSON.parse(row.action_items || '[]'),
      meetingTabs: JSON.parse(row.meeting_tabs || '[]'),
      rawContent: JSON.parse(row.raw_content || '{}')
    }));
  }

  getSummaryById(id) {
    const stmt = this.db.prepare('SELECT * FROM summaries WHERE id = ?');
    const row = stmt.get(id);
    
    if (!row) return null;
    
    return {
      ...row,
      keyPoints: JSON.parse(row.key_points || '[]'),
      decisions: JSON.parse(row.decisions || '[]'),
      actionItems: JSON.parse(row.action_items || '[]'),
      meetingTabs: JSON.parse(row.meeting_tabs || '[]'),
      rawContent: JSON.parse(row.raw_content || '{}')
    };
  }

  deleteSummary(id) {
    const stmt = this.db.prepare('DELETE FROM summaries WHERE id = ?');
    stmt.run(id);
  }

  // Action Items operations
  saveActionItem(actionItem, summaryId = null) {
    const stmt = this.db.prepare(`
      INSERT INTO action_items (summary_id, title, description, assignee, priority, due_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      summaryId,
      actionItem.title || actionItem.task || null,
      actionItem.description || null,
      actionItem.assignee || null,
      actionItem.priority || 'medium',
      actionItem.dueDate || actionItem.due_date || null
    );

    return result.lastInsertRowid;
  }

  saveActionItems(items, summaryId = null) {
    const insertStmt = this.db.prepare(`
      INSERT INTO action_items (summary_id, title, description, assignee, priority, due_date, completed)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = this.db.transaction((items) => {
      for (const item of items) {
        insertStmt.run(
          summaryId,
          item.title || item.task || null,
          item.description || null,
          item.assignee || null,
          item.priority || 'medium',
          item.dueDate || item.due_date || null,
          item.completed ? 1 : 0
        );
      }
    });

    insertMany(items);
  }

  getActionItems(summaryId = null) {
    let stmt;
    let rows;
    
    if (summaryId) {
      stmt = this.db.prepare('SELECT * FROM action_items WHERE summary_id = ? ORDER BY created_at DESC');
      rows = stmt.all(summaryId);
    } else {
      stmt = this.db.prepare('SELECT * FROM action_items ORDER BY created_at DESC');
      rows = stmt.all();
    }

    return rows.map(row => ({
      ...row,
      completed: Boolean(row.completed)
    }));
  }

  updateActionItem(id, updates) {
    const fields = [];
    const values = [];

    if (updates.title !== undefined) {
      fields.push('title = ?');
      values.push(updates.title);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.assignee !== undefined) {
      fields.push('assignee = ?');
      values.push(updates.assignee);
    }
    if (updates.priority !== undefined) {
      fields.push('priority = ?');
      values.push(updates.priority);
    }
    if (updates.dueDate !== undefined || updates.due_date !== undefined) {
      fields.push('due_date = ?');
      values.push(updates.dueDate || updates.due_date);
    }
    if (updates.completed !== undefined) {
      fields.push('completed = ?');
      values.push(updates.completed ? 1 : 0);
    }

    if (fields.length === 0) return;

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE action_items SET ${fields.join(', ')} WHERE id = ?
    `);

    stmt.run(...values);
  }

  deleteActionItem(id) {
    const stmt = this.db.prepare('DELETE FROM action_items WHERE id = ?');
    stmt.run(id);
  }

  // Meeting Tabs operations
  saveMeetingTab(tabData, summaryId = null) {
    const stmt = this.db.prepare(`
      INSERT INTO meeting_tabs (summary_id, title, url, tab_type, content_extracted)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      summaryId,
      tabData.title || null,
      tabData.url || null,
      tabData.type || tabData.tab_type || null,
      JSON.stringify(tabData.content || {})
    );

    return result.lastInsertRowid;
  }

  getMeetingTabs(summaryId = null) {
    let stmt;
    let rows;
    
    if (summaryId) {
      stmt = this.db.prepare('SELECT * FROM meeting_tabs WHERE summary_id = ? ORDER BY created_at DESC');
      rows = stmt.all(summaryId);
    } else {
      stmt = this.db.prepare('SELECT * FROM meeting_tabs ORDER BY created_at DESC');
      rows = stmt.all();
    }

    return rows.map(row => ({
      ...row,
      content: JSON.parse(row.content_extracted || '{}')
    }));
  }

  // Close database connection
  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

module.exports = DatabaseService;
