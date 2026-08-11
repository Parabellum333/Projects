const express = require('express');
const router = express.Router();
const db = require('../config/database');
const emailService = require('../services/emailService');

// Get daily top products
router.get('/daily-top', (req, res) => {
  try {
    const { date } = req.query;
    const queryDate = date || new Date().toISOString().split('T')[0];
    
    const topProducts = db.prepare(`
      SELECT p.*, d.rank, d.category as daily_category
      FROM daily_top_products d
      JOIN products p ON d.product_id = p.id
      WHERE d.date = ?
      ORDER BY d.rank ASC
      LIMIT 50
    `).all(queryDate);
    
    res.json({
      success: true,
      date: queryDate,
      count: topProducts.length,
      products: topProducts
    });
  } catch (error) {
    console.error('Error fetching daily top products:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update daily top products (called by cron job)
router.post('/daily-top/update', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // Get top products based on scores
    const topProducts = db.prepare(`
      SELECT * FROM products 
      WHERE is_trending = 1 OR trending_score > 70
      ORDER BY (demand_score + profit_potential - competition_score) DESC
      LIMIT 50
    `).all();
    
    // Save to daily_top_products
    const insertStmt = db.prepare(`
      INSERT OR REPLACE INTO daily_top_products (product_id, rank, date, category)
      VALUES (?, ?, ?, ?)
    `);
    
    const transaction = db.transaction((products) => {
      for (let i = 0; i < products.length; i++) {
        insertStmt.run(
          products[i].id,
          i + 1,
          today,
          products[i].category
        );
      }
    });
    
    transaction(topProducts);
    
    // Send daily digest to all shops
    const shops = db.prepare('SELECT * FROM shops').all();
    for (const shop of shops) {
      await emailService.sendDailyDigest(shop, topProducts);
    }
    
    res.json({
      success: true,
      message: `Updated ${topProducts.length} daily top products`,
      count: topProducts.length
    });
  } catch (error) {
    console.error('Error updating daily top products:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard statistics
router.get('/stats', (req, res) => {
  try {
    const { shop } = req.query;
    
    const stats = {
      total_products: db.prepare('SELECT COUNT(*) as count FROM products').get().count,
      trending_products: db.prepare('SELECT COUNT(*) as count FROM products WHERE is_trending = 1').get().count,
      avg_demand_score: db.prepare('SELECT AVG(demand_score) as avg FROM products').get().avg,
      avg_competition_score: db.prepare('SELECT AVG(competition_score) as avg FROM products').get().avg,
      avg_profit_potential: db.prepare('SELECT AVG(profit_potential) as avg FROM products').get().avg,
      categories: db.prepare('SELECT category, COUNT(*) as count FROM products GROUP BY category').all(),
      platforms: db.prepare('SELECT source_platform, COUNT(*) as count FROM products GROUP BY source_platform').all()
    };
    
    if (shop) {
      const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
      if (shopInfo) {
        stats.watchlist_count = db.prepare('SELECT COUNT(*) as count FROM watchlist WHERE shop_id = ?').get(shopInfo.id).count;
      }
    }
    
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
