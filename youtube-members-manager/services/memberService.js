const db = require('../config/database');
const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');

class MemberService {
  async getAllMembers() {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM members ORDER BY joined_at DESC', [], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  async getMemberById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM members WHERE id = ?', [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  async addMember(memberData) {
    return new Promise((resolve, reject) => {
      const { id, channel_id, name, email, joined_at, tier, duration_months, birthday } = memberData;
      
      db.run(
        `INSERT OR REPLACE INTO members (id, channel_id, name, email, joined_at, tier, duration_months, birthday, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [id, channel_id, name, email, joined_at, tier, duration_months, birthday],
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

  async updateMember(id, updates) {
    return new Promise((resolve, reject) => {
      const fields = [];
      const values = [];
      
      Object.keys(updates).forEach(key => {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      });
      
      values.push(id);
      
      const query = `UPDATE members SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
      
      db.run(query, values, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ success: true, changes: this.changes });
        }
      });
    });
  }

  async deleteMember(id) {
    return new Promise((resolve, reject) => {
      db.run('UPDATE members SET is_active = 0 WHERE id = ?', [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ success: true, changes: this.changes });
        }
      });
    });
  }

  async getTotalMembers() {
    return new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM members WHERE is_active = 1', [], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row.count);
        }
      });
    });
  }

  async getGrowthStats(period = 'week') {
    return new Promise((resolve, reject) => {
      const days = period === 'week' ? 7 : 30;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      const startDateStr = startDate.toISOString().split('T')[0];

      db.get(
        'SELECT COUNT(*) as count FROM members WHERE joined_at >= ? AND is_active = 1',
        [startDateStr],
        (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve({ period, count: row.count, startDate: startDateStr });
          }
        }
      );
    });
  }

  async getTopMembers(limit = 10) {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT name, duration_months, joined_at FROM members WHERE is_active = 1 ORDER BY duration_months DESC LIMIT ?',
        [limit],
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

  async exportToCSV(filePath) {
    const members = await this.getAllMembers();
    
    const csvWriter = createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'id', title: 'ID' },
        { id: 'name', title: 'Nume' },
        { id: 'email', title: 'Email' },
        { id: 'joined_at', title: 'Data Înscrierii' },
        { id: 'tier', title: 'Nivel' },
        { id: 'duration_months', title: 'Durată (luni)' },
        { id: 'is_active', title: 'Activ' }
      ]
    });

    return new Promise((resolve, reject) => {
      csvWriter.writeRecords(members)
        .then(() => {
          resolve({ success: true, filePath });
        })
        .catch(err => {
          reject(err);
        });
    });
  }

  async getMembersWithBirthdaysThisMonth() {
    return new Promise((resolve, reject) => {
      const currentMonth = new Date().getMonth() + 1;
      const currentMonthStr = currentMonth.toString().padStart(2, '0');
      
      db.all(
        "SELECT * FROM members WHERE strftime('%m', birthday) = ? AND is_active = 1",
        [currentMonthStr],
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
}

module.exports = new MemberService();
