const express = require('express');
const router = express.Router();
const db = require('../config/database');
const productScraper = require('../services/productScraper');
const aiAnalyzer = require('../services/aiAnalyzer');
const emailService = require('../services/emailService');

// Get all products with filters
router.get('/products', (req, res) => {
  try {
    const { shop, category, min_demand, max_competition, sort } = req.query;
    
    let query = `
      SELECT p.*, 
             CASE WHEN w.product_id IS NOT NULL THEN 1 ELSE 0 END as in_watchlist
      FROM products p
      LEFT JOIN watchlist w ON p.id = w.product_id
    `;
    
    const params = [];
    const whereConditions = [];
    
    if (shop) {
      const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
      if (shopInfo) {
        whereConditions.push(`w.shop_id = ? OR w.shop_id IS NULL`);
        params.push(shopInfo.id);
      }
    }
    
    if (category) {
      whereConditions.push(`p.category = ?`);
      params.push(category);
    }
    
    if (min_demand) {
      whereConditions.push(`p.demand_score >= ?`);
      params.push(parseInt(min_demand));
    }
    
    if (max_competition) {
      whereConditions.push(`p.competition_score <= ?`);
      params.push(parseInt(max_competition));
    }
    
    if (whereConditions.length > 0) {
      query += ' WHERE ' + whereConditions.join(' AND ');
    }
    
    // Sorting
    switch (sort) {
      case 'demand':
        query += ' ORDER BY p.demand_score DESC';
        break;
      case 'competition':
        query += ' ORDER BY p.competition_score ASC';
        break;
      case 'profit':
        query += ' ORDER BY p.profit_potential DESC';
        break;
      case 'trending':
        query += ' ORDER BY p.trending_score DESC, p.is_trending DESC';
        break;
      default:
        query += ' ORDER BY p.created_at DESC';
    }
    
    const products = db.prepare(query).all(...params);
    
    res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get single product details
router.get('/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json({
      success: true,
      product
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: error.message });
  }
});

// Analyze new products
router.post('/analyze', async (req, res) => {
  try {
    const { sources = ['all'] } = req.body;
    
    console.log('Starting product analysis...');
    
    let products = [];
    
    if (sources.includes('all') || sources.includes('shopify')) {
      const shopifyProducts = await productScraper.scrapeShopifyAppStore();
      products = [...products, ...shopifyProducts];
    }
    
    if (sources.includes('all') || sources.includes('tiktok')) {
      const tiktokProducts = await productScraper.scrapeTikTokTrending();
      products = [...products, ...tiktokProducts];
    }
    
    if (sources.includes('all') || sources.includes('instagram')) {
      const instagramProducts = await productScraper.scrapeInstagramReels();
      products = [...products, ...instagramProducts];
    }
    
    if (sources.includes('all') || sources.includes('amazon')) {
      const amazonProducts = await productScraper.scrapeAmazonBestsellers();
      products = [...products, ...amazonProducts];
    }
    
    // Analyze each product with AI
    const analyzedProducts = await Promise.all(
      products.map(async (product) => {
        const analysis = await aiAnalyzer.analyzeProduct(product);
        
        // Save to database
        const result = db.prepare(`
          INSERT INTO products (
            name, description, category, demand_score, competition_score,
            profit_potential, trending_score, source_platform, source_url,
            image_url, aliexpress_link, alibaba_link, temu_link, is_trending
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          product.name,
          product.description,
          product.category,
          analysis.demand_score,
          analysis.competition_score,
          analysis.profit_potential,
          analysis.trending_score,
          product.source_platform,
          product.source_url,
          product.image_url,
          product.aliexpress_link,
          product.alibaba_link,
          product.temu_link,
          analysis.trending_score > 80 ? 1 : 0
        );
        
        return {
          id: result.lastInsertRowid,
          ...product,
          ...analysis
        };
      })
    );
    
    // Identify top trending products
    const trendingAnalysis = await aiAnalyzer.identifyTrendingProducts(analyzedProducts);
    
    // Send notifications for trending products
    const shops = db.prepare('SELECT * FROM shops').all();
    for (const trending of trendingAnalysis.trending_products.slice(0, 3)) {
      const product = analyzedProducts.find(p => p.name === trending.product_name);
      if (product) {
        for (const shop of shops) {
          await emailService.sendTrendingNotification(shop, product);
        }
      }
    }
    
    res.json({
      success: true,
      message: `Analyzed ${analyzedProducts.length} products`,
      products: analyzedProducts,
      trending: trendingAnalysis.trending_products
    });
  } catch (error) {
    console.error('Error analyzing products:', error);
    res.status(500).json({ error: error.message });
  }
});

// Refresh products (trigger new scrape)
router.post('/refresh', async (req, res) => {
  try {
    // Trigger analysis in background
    setImmediate(async () => {
      try {
        await productScraper.scrapeAllSources();
        console.log('Product refresh completed');
      } catch (error) {
        console.error('Refresh error:', error);
      }
    });
    
    res.json({
      success: true,
      message: 'Product refresh started in background'
    });
  } catch (error) {
    console.error('Error starting refresh:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
