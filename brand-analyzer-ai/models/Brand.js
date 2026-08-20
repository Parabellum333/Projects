const db = require('../models/database');

class Brand {
  static create(name, websiteUrl, socialLinks, callback) {
    const sql = `INSERT INTO brands (name, website_url, social_links) VALUES (?, ?, ?)`;
    db.run(sql, [name, websiteUrl, JSON.stringify(socialLinks)], function(err) {
      if (err) {
        return callback(err, null);
      }
      callback(null, { id: this.lastID, name, websiteUrl, socialLinks });
    });
  }

  static getAll(callback) {
    const sql = `SELECT * FROM brands ORDER BY created_at DESC`;
    db.all(sql, [], callback);
  }

  static getById(id, callback) {
    const sql = `SELECT * FROM brands WHERE id = ?`;
    db.get(sql, [id], callback);
  }

  static updateToneAndStyle(id, tone, style, mainTopics, callback) {
    const sql = `UPDATE brands SET tone = ?, style = ?, main_topics = ? WHERE id = ?`;
    db.run(sql, [tone, style, JSON.stringify(mainTopics), id], callback);
  }
}

module.exports = Brand;
