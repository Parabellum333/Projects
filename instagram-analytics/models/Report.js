const db = require('../config/database');

class Report {
  // Adaugă un raport nou
  static create(reportData, callback) {
    const {
      account_id,
      report_type,
      period_start,
      period_end,
      pdf_path
    } = reportData;

    db.run(`
      INSERT INTO reports (account_id, report_type, period_start, period_end, pdf_path)
      VALUES (?, ?, ?, ?, ?)
    `, [account_id, report_type, period_start, period_end, pdf_path], function(err) {
      if (callback) callback(err, this);
    });
  }

  // Obține toate rapoartele pentru un cont
  static getByAccount(accountId, callback) {
    db.all(
      'SELECT * FROM reports WHERE account_id = ? ORDER BY generated_at DESC',
      [accountId],
      callback
    );
  }

  // Obține un raport după ID
  static getById(id, callback) {
    db.get('SELECT * FROM reports WHERE id = ?', [id], callback);
  }

  // Obține rapoarte după tip
  static getByType(accountId, reportType, callback) {
    db.all(
      'SELECT * FROM reports WHERE account_id = ? AND report_type = ? ORDER BY generated_at DESC',
      [accountId, reportType],
      callback
    );
  }

  // Șterge un raport
  static delete(id, callback) {
    db.run('DELETE FROM reports WHERE id = ?', [id], callback);
  }

  // Obține ultimele N rapoarte
  static getRecent(accountId, limit = 10, callback) {
    db.all(
      'SELECT * FROM reports WHERE account_id = ? ORDER BY generated_at DESC LIMIT ?',
      [accountId, limit],
      callback
    );
  }
}

module.exports = Report;
