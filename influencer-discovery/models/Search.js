const db = require('../database/init');

class Search {
  static create(data) {
    const stmt = db.prepare(`
      INSERT INTO searches (query, platform, filters, results_count)
      VALUES (@query, @platform, @filters, @results_count)
    `);

    return stmt.run(data);
  }

  static findAll(limit = 50) {
    return db.prepare('SELECT * FROM searches ORDER BY created_at DESC LIMIT ?').all(limit);
  }

  static findById(id) {
    return db.prepare('SELECT * FROM searches WHERE id = ?').get(id);
  }
}

module.exports = Search;
