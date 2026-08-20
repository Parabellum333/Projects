const express = require('express');
const router = express.Router();
const db = require('../models/database');
const tiktokService = require('../services/tiktok-shop-service');

// Search products with filters
router.post('/search', async (req, res) => {
  try {
    const {
      category,
      country,
      keywords,
      minPrice,
      maxPrice,
      minRating,
      minSales,
      page = 1,
      pageSize = 20
    } = req.body;

    const result = await tiktokService.searchProducts({
      category,
      country,
      keywords,
      minPrice,
      maxPrice,
      minRating,
      minSales,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    });

    // Save search to history
    const searchParams = JSON.stringify({
      category,
      country,
      keywords,
      minPrice,
      maxPrice,
      minRating,
      minSales
    });

    db.run(
      `INSERT INTO search_history (query_type, search_params, results_count) 
       VALUES (?, ?, ?)`,
      ['product_search', searchParams, result.products?.length || 0],
      (err) => {
        if (err) console.error('Error saving search history:', err);
      }
    );

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get trending products
router.get('/trending', async (req, res) => {
  try {
    const { country = 'US', limit = 100 } = req.query;
    
    const result = await tiktokService.getTrendingProducts(country, parseInt(limit));

    // Save search to history
    db.run(
      `INSERT INTO search_history (query_type, search_params, results_count) 
       VALUES (?, ?, ?)`,
      ['trending_products', JSON.stringify({ country, limit }), result.products?.length || 0],
      (err) => {
        if (err) console.error('Error saving search history:', err);
      }
    );

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get product details
router.get('/product/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await tiktokService.getProductDetails(id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Analyze competitors
router.get('/product/:id/competitors', async (req, res) => {
  try {
    const { id } = req.params;
    const { category } = req.query;
    
    const result = await tiktokService.analyzeCompetitors(id, category);

    // Save competitor analysis to database
    if (result.competitors && result.competitors.length > 0) {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO competitor_analysis 
        (product_id, competitor_id, competitor_name, price, sales, rating) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      result.competitors.forEach(comp => {
        stmt.run(id, comp.id, comp.shop_name || 'Unknown', comp.price, comp.sales, comp.rating);
      });
      
      stmt.finalize();
    }

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export data as CSV
router.post('/export', async (req, res) => {
  try {
    const { products } = req.body;
    
    if (!products || !Array.isArray(products)) {
      return res.status(400).json({ success: false, error: 'No products to export' });
    }

    // Generate CSV
    const headers = ['ID', 'Name', 'Category', 'Price', 'Sales', 'GMV', 'Conversion Rate', 'Rating', 'Country'];
    const csvRows = [headers.join(',')];
    
    products.forEach(product => {
      const row = [
        product.id,
        `"${product.name}"`,
        product.category,
        product.price,
        product.sales,
        product.gmv,
        product.conversion_rate,
        product.rating,
        product.country
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="tiktok_products.csv"');
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get search history
router.get('/history', (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    db.all(
      `SELECT * FROM search_history ORDER BY created_at DESC LIMIT ?`,
      [parseInt(limit)],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ success: false, error: err.message });
        }
        res.json({ success: true, data: rows });
      }
    );
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Save product
router.post('/save', (req, res) => {
  try {
    const product = req.body;
    
    db.run(
      `INSERT OR REPLACE INTO saved_products 
       (product_id, product_name, category, price, sales, gmv, conversion_rate, rating, country, data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id,
        product.name,
        product.category,
        product.price,
        product.sales,
        product.gmv,
        product.conversion_rate,
        product.rating,
        product.country,
        JSON.stringify(product)
      ],
      function(err) {
        if (err) {
          return res.status(500).json({ success: false, error: err.message });
        }
        res.json({ success: true, data: { id: this.lastID } });
      }
    );
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get saved products
router.get('/saved', (req, res) => {
  try {
    db.all(`SELECT * FROM saved_products ORDER BY saved_at DESC`, (err, rows) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      res.json({ success: true, data: rows });
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete saved product
router.delete('/saved/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    db.run(`DELETE FROM saved_products WHERE product_id = ?`, [id], function(err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      res.json({ success: true, data: { changes: this.changes } });
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
