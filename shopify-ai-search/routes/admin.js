const express = require('express');
const router = express.Router();
const { ensureAuthenticated, shopify } = require('../middleware/auth');
const shopifyService = require('../services/shopifyService');
const productService = require('../services/productService');

// Create Shopify session from stored token
const createSession = (shop, accessToken) => {
  return {
    id: shopify.session.getOfflineId(shop),
    shop,
    state: '',
    isOnline: false,
    accessToken,
  };
};

// Dashboard
router.get('/dashboard', ensureAuthenticated, async (req, res) => {
  try {
    const count = productService.getCount();
    const popularSearches = productService.getPopularSearches(5);
    
    res.render('admin/dashboard', {
      shop: req.session.shopDomain,
      productCount: count,
      popularSearches,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('error', { message: 'Failed to load dashboard' });
  }
});

// Index products from Shopify
router.post('/index', ensureAuthenticated, async (req, res) => {
  try {
    const session = createSession(req.session.shopDomain, req.session.shopifyAccessToken);
    const products = await shopifyService.fetchAllProducts(session);
    
    productService.indexProducts(products);
    
    res.json({ 
      success: true, 
      message: `Indexed ${products.length} products`,
      count: products.length 
    });
  } catch (error) {
    console.error('Index error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get all indexed products
router.get('/products', ensureAuthenticated, (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const products = productService.getAllProducts(limit, offset);
    const total = productService.getCount();
    
    res.render('admin/products', {
      shop: req.session.shopDomain,
      products,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Products error:', error);
    res.render('error', { message: 'Failed to load products' });
  }
});

// Update product priority
router.post('/products/:id/priority', ensureAuthenticated, (req, res) => {
  try {
    const { id } = req.params;
    const { priority } = req.body;
    
    productService.updatePriority(id, parseInt(priority));
    
    res.json({ 
      success: true, 
      message: 'Priority updated' 
    });
  } catch (error) {
    console.error('Priority update error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Install/Update ScriptTag
router.post('/install-widget', ensureAuthenticated, async (req, res) => {
  try {
    const session = createSession(req.session.shopDomain, req.session.shopifyAccessToken);
    const scriptUrl = `${process.env.HOST}/widget/search-widget.js`;
    
    await shopifyService.manageScriptTag(session, scriptUrl);
    
    res.json({ 
      success: true, 
      message: 'Search widget installed successfully' 
    });
  } catch (error) {
    console.error('Install widget error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Remove ScriptTag
router.post('/remove-widget', ensureAuthenticated, async (req, res) => {
  try {
    const session = createSession(req.session.shopDomain, req.session.shopifyAccessToken);
    const scriptUrl = `${process.env.HOST}/widget/search-widget.js`;
    
    await shopifyService.removeScriptTag(session, scriptUrl);
    
    res.json({ 
      success: true, 
      message: 'Search widget removed successfully' 
    });
  } catch (error) {
    console.error('Remove widget error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get filter options
router.get('/filters', ensureAuthenticated, (req, res) => {
  try {
    const productTypes = productService.getProductTypes();
    const vendors = productService.getVendors();
    
    res.json({
      productTypes,
      vendors,
    });
  } catch (error) {
    console.error('Filters error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

module.exports = router;
