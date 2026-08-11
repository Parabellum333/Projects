const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get watchlist for a shop
router.get('/watchlist', (req, res) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }
    
    const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopInfo) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    const watchlist = db.prepare(`
      SELECT p.*, w.added_at
      FROM watchlist w
      JOIN products p ON w.product_id = p.id
      WHERE w.shop_id = ?
      ORDER BY w.added_at DESC
    `).all(shopInfo.id);
    
    res.json({
      success: true,
      count: watchlist.length,
      watchlist
    });
  } catch (error) {
    console.error('Error fetching watchlist:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add product to watchlist
router.post('/watchlist/add', (req, res) => {
  try {
    const { shop, product_id } = req.body;
    
    if (!shop || !product_id) {
      return res.status(400).json({ error: 'Shop and product_id are required' });
    }
    
    const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopInfo) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    // Check if already in watchlist
    const existing = db.prepare(`
      SELECT * FROM watchlist WHERE shop_id = ? AND product_id = ?
    `).get(shopInfo.id, product_id);
    
    if (existing) {
      return res.json({
        success: true,
        message: 'Product already in watchlist',
        watchlist_id: existing.id
      });
    }
    
    const result = db.prepare(`
      INSERT INTO watchlist (shop_id, product_id)
      VALUES (?, ?)
    `).run(shopInfo.id, product_id);
    
    res.json({
      success: true,
      message: 'Product added to watchlist',
      watchlist_id: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    res.status(500).json({ error: error.message });
  }
});

// Remove product from watchlist
router.delete('/watchlist/remove/:product_id', (req, res) => {
  try {
    const { product_id } = req.params;
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }
    
    const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopInfo) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    db.prepare(`
      DELETE FROM watchlist 
      WHERE shop_id = ? AND product_id = ?
    `).run(shopInfo.id, product_id);
    
    res.json({
      success: true,
      message: 'Product removed from watchlist'
    });
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    res.status(500).json({ error: error.message });
  }
});

// Check if product is in watchlist
router.get('/watchlist/check/:product_id', (req, res) => {
  try {
    const { product_id } = req.params;
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }
    
    const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopInfo) {
      return res.json({ in_watchlist: false });
    }
    
    const existing = db.prepare(`
      SELECT * FROM watchlist WHERE shop_id = ? AND product_id = ?
    `).get(shopInfo.id, product_id);
    
    res.json({
      in_watchlist: !!existing,
      added_at: existing ? existing.added_at : null
    });
  } catch (error) {
    console.error('Error checking watchlist:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
