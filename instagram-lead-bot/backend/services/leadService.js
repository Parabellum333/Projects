const db = require('../models/database');

class LeadService {
  /**
   * Get all keywords from database
   */
  getKeywords() {
    const keywords = db.prepare('SELECT keyword FROM keywords WHERE is_active = 1').all();
    return keywords.map(k => k.keyword.toLowerCase());
  }

  /**
   * Add a new keyword
   */
  addKeyword(keyword) {
    try {
      db.prepare('INSERT OR IGNORE INTO keywords (keyword) VALUES (?)').run(keyword.toLowerCase());
      return true;
    } catch (error) {
      console.error('Error adding keyword:', error.message);
      return false;
    }
  }

  /**
   * Remove a keyword
   */
  removeKeyword(keyword) {
    try {
      db.prepare('DELETE FROM keywords WHERE keyword = ?').run(keyword.toLowerCase());
      return true;
    } catch (error) {
      console.error('Error removing keyword:', error.message);
      return false;
    }
  }

  /**
   * Check if comment contains any keyword
   */
  matchKeyword(commentText) {
    const keywords = this.getKeywords();
    const text = commentText.toLowerCase();
    
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        return keyword;
      }
    }
    return null;
  }

  /**
   * Save a lead to database
   */
  saveLead(leadData) {
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO leads 
        (instagram_user_id, username, full_name, comment_text, comment_id, post_id, keyword_matched, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'new')
      `);

      stmt.run(
        leadData.instagram_user_id,
        leadData.username,
        leadData.full_name || null,
        leadData.comment_text,
        leadData.comment_id,
        leadData.post_id,
        leadData.keyword_matched
      );

      this.logAction('LEAD_SAVED', `User: ${leadData.username}, Keyword: ${leadData.keyword_matched}`);
      return true;
    } catch (error) {
      console.error('Error saving lead:', error.message);
      return false;
    }
  }

  /**
   * Mark DM as sent
   */
  markDMSent(commentId, dmSent = true) {
    try {
      db.prepare(`
        UPDATE leads 
        SET dm_sent = ?, dm_sent_at = CURRENT_TIMESTAMP, status = 'contacted'
        WHERE comment_id = ?
      `).run(dmSent ? 1 : 0, commentId);

      return true;
    } catch (error) {
      console.error('Error marking DM as sent:', error.message);
      return false;
    }
  }

  /**
   * Get all leads with filters
   */
  getLeads(filters = {}) {
    let query = 'SELECT * FROM leads WHERE 1=1';
    const params = [];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.keyword) {
      query += ' AND keyword_matched = ?';
      params.push(filters.keyword);
    }

    if (filters.dateFrom) {
      query += ' AND created_at >= ?';
      params.push(filters.dateFrom);
    }

    if (filters.dateTo) {
      query += ' AND created_at <= ?';
      params.push(filters.dateTo);
    }

    query += ' ORDER BY created_at DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    return db.prepare(query).all(...params);
  }

  /**
   * Get lead statistics
   */
  getStatistics() {
    const stats = {};

    // Total leads
    stats.totalLeads = db.prepare('SELECT COUNT(*) as count FROM leads').get().count;

    // Leads by status
    stats.byStatus = db.prepare(`
      SELECT status, COUNT(*) as count 
      FROM leads 
      GROUP BY status
    `).all();

    // Leads by keyword
    stats.byKeyword = db.prepare(`
      SELECT keyword_matched, COUNT(*) as count 
      FROM leads 
      WHERE keyword_matched IS NOT NULL
      GROUP BY keyword_matched
      ORDER BY count DESC
    `).all();

    // Recent leads (last 7 days)
    stats.recentLeads = db.prepare(`
      SELECT COUNT(*) as count 
      FROM leads 
      WHERE created_at >= datetime('now', '-7 days')
    `).get().count;

    // DMs sent today
    stats.dmSentToday = db.prepare(`
      SELECT COUNT(*) as count 
      FROM leads 
      WHERE dm_sent = 1 
      AND date(dm_sent_at) = date('now')
    `).get().count;

    // Conversion rate (DMs sent / total leads)
    stats.conversionRate = stats.totalLeads > 0 
      ? ((db.prepare('SELECT COUNT(*) as count FROM leads WHERE dm_sent = 1').get().count / stats.totalLeads) * 100).toFixed(2)
      : 0;

    return stats;
  }

  /**
   * Export leads to CSV format
   */
  exportToCSV() {
    const leads = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
    
    const headers = [
      'ID',
      'Instagram User ID',
      'Username',
      'Full Name',
      'Comment Text',
      'Comment ID',
      'Post ID',
      'Keyword Matched',
      'DM Sent',
      'DM Sent At',
      'Status',
      'Created At'
    ];

    const rows = leads.map(lead => [
      lead.id,
      lead.instagram_user_id,
      lead.username,
      lead.full_name || '',
      `"${(lead.comment_text || '').replace(/"/g, '""')}"`,
      lead.comment_id,
      lead.post_id,
      lead.keyword_matched || '',
      lead.dm_sent ? 'Yes' : 'No',
      lead.dm_sent_at || '',
      lead.status,
      lead.created_at
    ]);

    return { headers, rows };
  }

  /**
   * Update lead status
   */
  updateLeadStatus(leadId, status) {
    try {
      db.prepare('UPDATE leads SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, leadId);
      return true;
    } catch (error) {
      console.error('Error updating lead status:', error.message);
      return false;
    }
  }

  /**
   * Log bot action
   */
  logAction(action, details) {
    try {
      db.prepare('INSERT INTO bot_logs (action, details) VALUES (?, ?)').run(action, details);
    } catch (error) {
      console.error('Error logging action:', error.message);
    }
  }

  /**
   * Get recent logs
   */
  getLogs(limit = 50) {
    return db.prepare('SELECT * FROM bot_logs ORDER BY created_at DESC LIMIT ?').all(limit);
  }

  /**
   * Get DM templates
   */
  getDMTemplates() {
    return db.prepare('SELECT * FROM dm_templates').all();
  }

  /**
   * Get default DM template
   */
  getDefaultDMTemplate() {
    return db.prepare('SELECT * FROM dm_templates WHERE is_default = 1').get();
  }

  /**
   * Update DM template
   */
  updateDMTemplate(id, name, template, isDefault = 0) {
    try {
      if (isDefault) {
        db.prepare('UPDATE dm_templates SET is_default = 0').run();
      }
      db.prepare('UPDATE dm_templates SET name = ?, template = ?, is_default = ? WHERE id = ?').run(name, template, isDefault ? 1 : 0, id);
      return true;
    } catch (error) {
      console.error('Error updating template:', error.message);
      return false;
    }
  }
}

module.exports = new LeadService();
