const express = require('express');
const router = express.Router();
const db = require('../models/database');
const config = require('../config');

// Get trending products with GMV and conversion rates
router.get('/products/trending', async (req, res) => {
  try {
    const database = db.getDb();
    const { limit = 20, category } = req.query;
    
    let query = `
      SELECT * FROM products 
      WHERE is_trending = 1
    `;
    
    if (category) {
      query += ' AND category = ?';
      const products = database.prepare(query + ' ORDER BY trend_score DESC, gmv DESC LIMIT ?').all(category, parseInt(limit));
    } else {
      const products = database.prepare(query + ' ORDER BY trend_score DESC, gmv DESC LIMIT ?').all(parseInt(limit));
    }

    res.json({ success: true, data: products });
  } catch (error) {
    console.error('Error fetching trending products:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search products
router.get('/products/search', async (req, res) => {
  try {
    const database = db.getDb();
    const { keyword, minGmv, maxPrice, category } = req.query;
    
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    
    if (keyword) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    
    if (minGmv) {
      query += ' AND gmv >= ?';
      params.push(parseFloat(minGmv));
    }
    
    if (maxPrice) {
      query += ' AND price <= ?';
      params.push(parseFloat(maxPrice));
    }
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    query += ' ORDER BY gmv DESC, conversion_rate DESC LIMIT 50';
    
    const products = database.prepare(query).all(...params);
    res.json({ success: true, data: products });
  } catch (error) {
    console.error('Error searching products:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get product details
router.get('/products/:id', async (req, res) => {
  try {
    const database = db.getDb();
    const product = database.prepare('SELECT * FROM products WHERE product_id = ?').get(req.params.id);
    
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    
    res.json({ success: true, data: product });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add/update product (for manual entry or API sync)
router.post('/products', async (req, res) => {
  try {
    const database = db.getDb();
    const {
      product_id, name, description, price, currency,
      gmv, conversion_rate, sales_count, views_count,
      likes_count, category, shop_name, image_url, product_url
    } = req.body;
    
    // Check if product exists
    const existing = database.prepare('SELECT id FROM products WHERE product_id = ?').get(product_id);
    
    if (existing) {
      database.prepare(`
        UPDATE products SET
          name = ?, description = ?, price = ?, currency = ?,
          gmv = ?, conversion_rate = ?, sales_count = ?,
          views_count = ?, likes_count = ?, category = ?,
          shop_name = ?, image_url = ?, product_url = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE product_id = ?
      `).run(
        name, description, price, currency, gmv, conversion_rate,
        sales_count, views_count, likes_count, category,
        shop_name, image_url, product_url, product_id
      );
    } else {
      database.prepare(`
        INSERT INTO products (
          product_id, name, description, price, currency,
          gmv, conversion_rate, sales_count, views_count,
          likes_count, category, shop_name, image_url, product_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        product_id, name, description, price, currency || 'USD',
        gmv || 0, conversion_rate || 0, sales_count || 0,
        views_count || 0, likes_count || 0, category,
        shop_name, image_url, product_url
      );
    }
    
    res.json({ success: true, message: 'Product saved successfully' });
  } catch (error) {
    console.error('Error saving product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get product analytics
router.get('/products/:id/analytics', async (req, res) => {
  try {
    const database = db.getDb();
    const { days = 30 } = req.query;
    
    const analytics = database.prepare(`
      SELECT date, metric_name, metric_value
      FROM analytics
      WHERE video_id = ?
        AND date >= date('now', '-' || ? || ' days')
      ORDER BY date DESC
    `).all(req.params.id, parseInt(days));
    
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('Error fetching product analytics:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Calculate trend scores
router.post('/calculate-trends', async (req, res) => {
  try {
    const database = db.getDb();
    
    // Update trend scores based on GMV growth and engagement
    database.exec(`
      UPDATE products SET
        trend_score = (
          (gmv / 1000) * 0.4 +
          (conversion_rate * 10) * 0.3 +
          ((likes_count + 0.0) / (views_count + 1)) * 100 * 0.3
        ),
        is_trending = CASE WHEN
          (gmv / 1000) * 0.4 +
          (conversion_rate * 10) * 0.3 +
          ((likes_count + 0.0) / (views_count + 1)) * 100 * 0.3 > 5
        THEN 1 ELSE 0 END,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    res.json({ success: true, message: 'Trend scores calculated' });
  } catch (error) {
    console.error('Error calculating trends:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
