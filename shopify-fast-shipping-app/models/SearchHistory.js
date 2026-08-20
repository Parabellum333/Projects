const db = require('../config/database');

class SearchHistory {
  static create(userId, query, queryType, resultsCount, callback) {
    const sql = `INSERT INTO search_history (user_id, query, query_type, results_count) VALUES (?, ?, ?, ?)`;
    db.run(sql, [userId, query, queryType, resultsCount], function(err) {
      if (err) return callback(err);
      callback(null, { id: this.lastID, user_id: userId, query, query_type: queryType, results_count: resultsCount });
    });
  }

  static findByUser(userId, limit = 20, callback) {
    const sql = `SELECT * FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`;
    db.all(sql, [userId, limit], callback);
  }

  static delete(id, userId, callback) {
    const sql = `DELETE FROM search_history WHERE id = ? AND user_id = ?`;
    db.run(sql, [id, userId], callback);
  }

  static clearAll(userId, callback) {
    const sql = `DELETE FROM search_history WHERE user_id = ?`;
    db.run(sql, [userId], callback);
  }
}

module.exports = SearchHistory;
