const express = require('express');
const router = express.Router();
const productService = require('../services/productService');
const cashbackService = require('../services/cashbackService');

// Track a new product
router.post('/products/track', (req, res) => {
  try {
    const result = productService.trackProduct(req.body);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error tracking product:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all tracked products
router.get('/products/tracked', (req, res) => {
  try {
    const products = productService.getTrackedProducts();
    res.json({ success: true, products });
  } catch (error) {
    console.error('Error getting tracked products:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get price history for a product
router.get('/products/history/:url?', (req, res) => {
  try {
    const { url } = req.params;
    const history = url 
      ? productService.getPriceHistory(url)
      : productService.getAllPriceHistory();
    res.json({ success: true, history });
  } catch (error) {
    console.error('Error getting price history:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all price history (alias)
router.get('/products/history', (req, res) => {
  try {
    const history = productService.getAllPriceHistory();
    res.json({ success: true, history });
  } catch (error) {
    console.error('Error getting price history:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update product price
router.put('/products/price', (req, res) => {
  try {
    const { url, price } = req.body;
    const result = productService.updateProductPrice(url, price);
    res.json(result);
  } catch (error) {
    console.error('Error updating product price:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete a product
router.delete('/products/:url', (req, res) => {
  try {
    const { url } = req.params;
    const result = productService.deleteProduct(url);
    res.json(result);
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Check for price drops
router.get('/products/check-prices', (req, res) => {
  try {
    const result = productService.checkPriceDrops();
    res.json(result);
  } catch (error) {
    console.error('Error checking prices:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Extract product info from URL
router.post('/product/extract', (req, res) => {
  try {
    const { url } = req.body;
    const productInfo = productService.extractProductInfo(url);
    res.json(productInfo);
  } catch (error) {
    console.error('Error extracting product info:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get cashback offers for a URL
router.get('/cashback/offers', (req, res) => {
  try {
    const { url } = req.query;
    if (!url) {
      return res.status(400).json({ success: false, message: 'URL is required' });
    }
    const offers = cashbackService.getCashbackOffers(url);
    res.json({ success: true, offers });
  } catch (error) {
    console.error('Error getting cashback offers:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Activate cashback for a product
router.post('/cashback/activate', (req, res) => {
  try {
    const result = cashbackService.activateCashback(req.body);
    if (result.success) {
      res.json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    console.error('Error activating cashback:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get user's activated cashback
router.get('/cashback/user', (req, res) => {
  try {
    const cashback = cashbackService.getUserCashback();
    res.json({ success: true, cashback });
  } catch (error) {
    console.error('Error getting user cashback:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update cashback offers (admin/cron endpoint)
router.post('/cashback/update', (req, res) => {
  try {
    const result = cashbackService.updateCashbackOffers();
    res.json(result);
  } catch (error) {
    console.error('Error updating cashback:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add new cashback offer (admin endpoint)
router.post('/cashback/offers', (req, res) => {
  try {
    const result = cashbackService.addCashbackOffer(req.body);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error adding cashback offer:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Deactivate cashback offer (admin endpoint)
router.put('/cashback/offers/:id/deactivate', (req, res) => {
  try {
    const { id } = req.params;
    const result = cashbackService.deactivateOffer(parseInt(id));
    res.json(result);
  } catch (error) {
    console.error('Error deactivating offer:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
