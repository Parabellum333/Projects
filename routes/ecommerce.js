const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

const SUPPORTED_PLATFORMS = ['shopify', 'emag', 'olx'];

router.get('/', (req, res) => {
  res.render('pages/ecommerce', { 
    title: 'E-commerce Product Description',
    platforms: SUPPORTED_PLATFORMS 
  });
});

router.post('/generate', async (req, res) => {
  try {
    const { productName, features, platform } = req.body;
    
    if (!productName || !features) {
      return res.status(400).json({ success: false, error: 'Product name and features are required' });
    }

    if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) {
      return res.status(400).json({ success: false, error: 'Invalid platform' });
    }

    const description = await openAIService.generateProductDescription(productName, features, platform);
    
    // Extract SEO keywords
    const keywordMatch = description.match(/(?:keywords?|tags?|seo)[\s\S]{0,200}/i);
    const seoKeywords = keywordMatch ? keywordMatch[0] : '';

    db.run(
      'INSERT INTO products (user_id, product_name, platform, features, description, seo_keywords) VALUES (?, ?, ?, ?, ?, ?)',
      [1, productName, platform, features, description, seoKeywords],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, description, seoKeywords });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/products', (req, res) => {
  db.all('SELECT * FROM products ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, products: rows });
  });
});

module.exports = router;
