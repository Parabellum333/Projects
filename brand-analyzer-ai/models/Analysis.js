const db = require('../models/database');

class Analysis {
  static create(brandId, websiteContent, socialContent, filesData, callback) {
    const sql = `INSERT INTO analyses (brand_id, website_content, social_content, files_data) VALUES (?, ?, ?, ?)`;
    db.run(sql, [brandId, websiteContent, socialContent, JSON.stringify(filesData)], function(err) {
      if (err) {
        return callback(err, null);
      }
      callback(null, { id: this.lastID, brandId });
    });
  }

  static updateRecommendations(id, llmRecs, promptRecs, productionPlan, callback) {
    const sql = `UPDATE analyses SET llm_recommendations = ?, prompt_recommendations = ?, production_plan = ? WHERE id = ?`;
    db.run(sql, [JSON.stringify(llmRecs), JSON.stringify(promptRecs), JSON.stringify(productionPlan), id], callback);
  }

  static getByBrandId(brandId, callback) {
    const sql = `SELECT * FROM analyses WHERE brand_id = ? ORDER BY created_at DESC LIMIT 1`;
    db.get(sql, [brandId], callback);
  }

  static getById(id, callback) {
    const sql = `SELECT * FROM analyses WHERE id = ?`;
    db.get(sql, [id], callback);
  }
}

module.exports = Analysis;
