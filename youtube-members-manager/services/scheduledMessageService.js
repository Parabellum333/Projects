const db = require('../config/database');

class ScheduledMessageService {
  async createScheduledMessage(memberId, messageType, messageContent, scheduledFor) {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO scheduled_messages (member_id, message_type, message_content, scheduled_for) VALUES (?, ?, ?, ?)',
        [memberId, messageType, messageContent, scheduledFor],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ success: true, id: this.lastID });
          }
        }
      );
    });
  }

  async getScheduledMessages(status = 'pending') {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM scheduled_messages WHERE status = ? ORDER BY scheduled_for ASC',
        [status],
        (err, rows) => {
          if (err) {
            reject(err);
          } else {
            resolve(rows);
          }
        }
      );
    });
  }

  async updateMessageStatus(id, status) {
    return new Promise((resolve, reject) => {
      const sentAt = status === 'sent' ? new Date().toISOString() : null;
      
      db.run(
        'UPDATE scheduled_messages SET status = ?, sent_at = ? WHERE id = ?',
        [status, sentAt, id],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ success: true, changes: this.changes });
          }
        }
      );
    });
  }

  async deleteScheduledMessage(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM scheduled_messages WHERE id = ?', [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ success: true, changes: this.changes });
        }
      });
    });
  }

  async getDueMessages() {
    return new Promise((resolve, reject) => {
      const now = new Date().toISOString();
      
      db.all(
        "SELECT sm.*, m.name, m.email FROM scheduled_messages sm JOIN members m ON sm.member_id = m.id WHERE sm.status = 'pending' AND sm.scheduled_for <= ?",
        [now],
        (err, rows) => {
          if (err) {
            reject(err);
          } else {
            resolve(rows);
          }
        }
      );
    });
  }

  async logMessage(memberId, messageType, messageContent, status = 'sent') {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO message_logs (member_id, message_type, message_content, status) VALUES (?, ?, ?, ?)',
        [memberId, messageType, messageContent, status],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ success: true, id: this.lastID });
          }
        }
      );
    });
  }

  async getMessageLogs(memberId = null, limit = 50) {
    return new Promise((resolve, reject) => {
      let query = 'SELECT * FROM message_logs';
      const params = [];
      
      if (memberId) {
        query += ' WHERE member_id = ?';
        params.push(memberId);
      }
      
      query += ' ORDER BY sent_at DESC LIMIT ?';
      params.push(limit);
      
      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }
}

module.exports = new ScheduledMessageService();
