const db = require('./database');

class Prediction {
  static save(predictionData) {
    const stmt = db.prepare(`
      INSERT INTO predictions (total_budget, google_ads_allocation, meta_allocation, tiktok_allocation, predicted_revenue)
      VALUES (?, ?, ?, ?, ?)
    `);

    return stmt.run(
      predictionData.total_budget,
      predictionData.google_ads_allocation,
      predictionData.meta_allocation,
      predictionData.tiktok_allocation,
      predictionData.predicted_revenue
    );
  }

  static getAll(limit = 50) {
    const query = `
      SELECT * FROM predictions
      ORDER BY created_at DESC
      LIMIT ?
    `;

    return db.prepare(query).all(limit);
  }

  static getLatest() {
    const query = `
      SELECT * FROM predictions
      ORDER BY created_at DESC
      LIMIT 1
    `;

    return db.prepare(query).get();
  }
}

module.exports = Prediction;
