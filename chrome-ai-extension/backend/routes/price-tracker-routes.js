const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');
const logger = require('../config/logger');

// Add product to track
router.post('/track', async (req, res) => {
  try {
    const { userId, productName, productUrl, targetPrice, currency, imageUrl } = req.body;
    
    if (!userId || !productUrl) {
      return res.status(400).json({ error: 'User ID and product URL are required' });
    }

    const id = uuidv4();
    const dbInstance = db.getDb();
    
    // Get initial price
    const currentPrice = await fetchProductPrice(productUrl);
    
    const stmt = dbInstance.prepare(`
      INSERT INTO price_tracks 
      (id, user_id, product_name, product_url, current_price, target_price, currency, image_url, last_checked)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id, 
      userId, 
      productName || 'Unknown Product', 
      productUrl, 
      currentPrice, 
      targetPrice, 
      currency || 'USD',
      imageUrl,
      new Date().toISOString()
    );
    
    // Add to price history
    const historyId = uuidv4();
    const historyStmt = dbInstance.prepare(`
      INSERT INTO price_history (id, price_track_id, price)
      VALUES (?, ?, ?)
    `);
    historyStmt.run(historyId, id, currentPrice);
    
    res.json({ id, currentPrice, message: 'Product added to tracking' });
  } catch (error) {
    logger.error('Error adding product to track:', error);
    res.status(500).json({ error: 'Failed to add product' });
  }
});

// Get all tracked products for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      SELECT * FROM price_tracks WHERE user_id = ? ORDER BY created_at DESC
    `);
    
    const products = stmt.all(userId);
    
    res.json({ products });
  } catch (error) {
    logger.error('Error fetching tracked products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Get price history for a product
router.get('/history/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      SELECT * FROM price_history 
      WHERE price_track_id = ? 
      ORDER BY checked_at DESC
    `);
    
    const history = stmt.all(productId);
    
    res.json({ history });
  } catch (error) {
    logger.error('Error fetching price history:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Update price for a product
router.put('/:id/price', async (req, res) => {
  try {
    const { id } = req.params;
    const { price } = req.body;
    
    if (!price) {
      return res.status(400).json({ error: 'Price is required' });
    }

    const dbInstance = db.getDb();
    
    // Update current price
    const updateStmt = dbInstance.prepare(`
      UPDATE price_tracks 
      SET current_price = ?, last_checked = ?
      WHERE id = ?
    `);
    updateStmt.run(price, new Date().toISOString(), id);
    
    // Add to history
    const historyId = uuidv4();
    const historyStmt = dbInstance.prepare(`
      INSERT INTO price_history (id, price_track_id, price)
      VALUES (?, ?, ?)
    `);
    historyStmt.run(historyId, id, price);
    
    // Check if price dropped below target
    const track = dbInstance.prepare('SELECT * FROM price_tracks WHERE id = ?').get(id);
    if (track && track.target_price && price <= track.target_price && track.alert_enabled) {
      logger.info(`Price alert: ${track.product_name} dropped to ${price}`);
      // In production, send notification here
    }
    
    res.json({ message: 'Price updated', currentPrice: price });
  } catch (error) {
    logger.error('Error updating price:', error);
    res.status(500).json({ error: 'Failed to update price' });
  }
});

// Delete tracked product
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    const dbInstance = db.getDb();
    const stmt = dbInstance.prepare('DELETE FROM price_tracks WHERE id = ? AND user_id = ?');
    const result = stmt.run(id, userId);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json({ message: 'Product removed from tracking' });
  } catch (error) {
    logger.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Helper function to fetch product price
async function fetchProductPrice(url) {
  // Mock implementation - in production, use web scraping or retailer APIs
  await new Promise(resolve => setTimeout(resolve, 100));
  return parseFloat((Math.random() * 100 + 10).toFixed(2));
}

module.exports = router;
