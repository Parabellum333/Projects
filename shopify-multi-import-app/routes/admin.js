const express = require('express');
const router = express.Router();
const { requireAuth } = require('./index');
const Product = require('../models/Product');
const ImportLog = require('../models/ImportLog');
const Shop = require('../models/Shop');

// Middleware to ensure auth
router.use(requireAuth);

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const shopId = req.shop.id;
    
    // Get statistics
    const totalProducts = Product.findAllByShop(shopId).length;
    const draftProducts = Product.findAllByShop(shopId, { status: 'draft' }).length;
    const activeProducts = Product.findAllByShop(shopId, { status: 'active' }).length;
    const recentLogs = ImportLog.getRecentLogs(shopId, 10);
    
    // Platform breakdown
    const platforms = ['aliexpress', 'alibaba', 'temu', 'shein', 'amazon', 'ebay'];
    const platformStats = {};
    
    platforms.forEach(platform => {
      const count = Product.findAllByShop(shopId, { platform }).length;
      platformStats[platform] = count;
    });

    res.render('admin/dashboard', {
      title: 'Dashboard',
      shop: req.shop,
      stats: {
        totalProducts,
        draftProducts,
        activeProducts,
        platformStats,
      },
      recentLogs,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).render('error', { 
      message: 'Failed to load dashboard' 
    });
  }
});

// Products library
router.get('/products', async (req, res) => {
  try {
    const shopId = req.shop.id;
    const { status, platform, page = 1 } = req.query;
    const limit = 20;
    const offset = (page - 1) * limit;

    const products = Product.findAllWithDetails(shopId);
    
    // Filter if needed
    let filteredProducts = products;
    if (status) {
      filteredProducts = products.filter(p => p.status === status);
    }
    if (platform) {
      filteredProducts = products.filter(p => p.source_platform === platform);
    }

    res.render('admin/products/index', {
      title: 'Product Library',
      shop: req.shop,
      products: filteredProducts,
      filters: { status, platform },
    });
  } catch (error) {
    console.error('Products error:', error);
    res.status(500).render('error', { 
      message: 'Failed to load products' 
    });
  }
});

// Single product view
router.get('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const product = Product.findById(id);

    if (!product || product.shop_id !== req.shop.id) {
      return res.status(404).render('error', { 
        message: 'Product not found' 
      });
    }

    const images = Product.getImages(id);
    const variants = Product.getVariants(id);

    res.render('admin/products/edit', {
      title: 'Edit Product',
      shop: req.shop,
      product,
      images,
      variants,
    });
  } catch (error) {
    console.error('Product view error:', error);
    res.status(500).render('error', { 
      message: 'Failed to load product' 
    });
  }
});

// Import history
router.get('/history', async (req, res) => {
  try {
    const shopId = req.shop.id;
    const { status, action } = req.query;

    const logs = ImportLog.findAllByShop(shopId, { 
      status: status || undefined,
      action: action || undefined,
      limit: 100 
    });

    res.render('admin/history', {
      title: 'Import History',
      shop: req.shop,
      logs,
      filters: { status, action },
    });
  } catch (error) {
    console.error('History error:', error);
    res.status(500).render('error', { 
      message: 'Failed to load history' 
    });
  }
});

// Settings
router.get('/settings', async (req, res) => {
  res.render('admin/settings', {
    title: 'Settings',
    shop: req.shop,
  });
});

module.exports = router;
