const express = require('express');
const router = express.Router();
const Store = require('../models/Store');
const Product = require('../models/Product');
const BuildLog = require('../models/BuildLog');
const StoreBuilderService = require('../services/StoreBuilderService');
const ShopifyService = require('../services/ShopifyService');
const { ensureAuthenticated } = require('../middleware/auth');

// Dashboard home
router.get('/', ensureAuthenticated, (req, res) => {
  const store = req.session.store;
  const buildStatus = StoreBuilderService.getBuildStatus(store.id);
  
  res.render('dashboard/index', {
    store,
    buildStatus,
    title: 'Dashboard'
  });
});

// Start building store
router.post('/build/start', ensureAuthenticated, async (req, res) => {
  try {
    const { niche } = req.body;
    
    if (!niche || niche.trim() === '') {
      return res.status(400).json({ error: 'Niche is required' });
    }

    // Update store with niche
    Store.updateProgress(req.session.shopifyStoreId, 0, 'starting');
    
    // Start async build process
    StoreBuilderService.startBuild(req.session.shopifyStoreId, niche.trim())
      .then(result => {
        console.log('Build completed:', result);
        // Refresh session store data
        req.session.store = Store.getById(req.session.shopifyStoreId);
      })
      .catch(error => {
        console.error('Build failed:', error.message);
      });

    res.json({ success: true, message: 'Build started' });
  } catch (error) {
    console.error('Error starting build:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get build status
router.get('/build/status', ensureAuthenticated, (req, res) => {
  const status = StoreBuilderService.getBuildStatus(req.session.shopifyStoreId);
  res.json(status);
});

// Products management
router.get('/products', ensureAuthenticated, (req, res) => {
  const store = req.session.store;
  const products = Product.getByStoreId(store.id);
  
  res.render('dashboard/products', {
    store,
    products,
    title: 'Products'
  });
});

// Edit product
router.get('/products/:id/edit', ensureAuthenticated, (req, res) => {
  const product = Product.getById(req.params.id);
  
  if (!product || product.store_id !== req.session.shopifyStoreId) {
    return res.status(404).render('error', { message: 'Product not found' });
  }
  
  res.render('dashboard/product-edit', {
    product,
    store: req.session.store,
    title: 'Edit Product'
  });
});

// Update product
router.post('/products/:id', ensureAuthenticated, async (req, res) => {
  try {
    const product = Product.getById(req.params.id);
    
    if (!product || product.store_id !== req.session.shopifyStoreId) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const updatedData = {
      title: req.body.title,
      description: req.body.description,
      vendor: req.body.vendor,
      productType: req.body.product_type,
      tags: req.body.tags,
      price: parseFloat(req.body.price),
      comparePrice: req.body.compare_price ? parseFloat(req.body.compare_price) : null,
      sku: req.body.sku,
      inventoryQuantity: parseInt(req.body.inventory_quantity) || 0,
      seoTitle: req.body.seo_title,
      seoDescription: req.body.seo_description
    };

    Product.update(product.id, updatedData);

    // Sync to Shopify if already synced
    if (product.shopify_product_id) {
      try {
        const shopifyService = new ShopifyService(
          req.session.shopifyAccessToken,
          req.session.shopifyDomain
        );
        await shopifyService.updateProduct(product.shopify_product_id, updatedData);
      } catch (error) {
        console.error('Failed to sync to Shopify:', error.message);
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating product:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Delete product
router.delete('/products/:id', ensureAuthenticated, async (req, res) => {
  try {
    const product = Product.getById(req.params.id);
    
    if (!product || product.store_id !== req.session.shopifyStoreId) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Delete from Shopify if synced
    if (product.shopify_product_id) {
      try {
        const shopifyService = new ShopifyService(
          req.session.shopifyAccessToken,
          req.session.shopifyDomain
        );
        await shopifyService.deleteProduct(product.shopify_product_id);
      } catch (error) {
        console.error('Failed to delete from Shopify:', error.message);
      }
    }

    Product.delete(product.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting product:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Store settings
router.get('/settings', ensureAuthenticated, (req, res) => {
  const store = req.session.store;
  const logs = BuildLog.getByStoreId(store.id);
  
  res.render('dashboard/settings', {
    store,
    logs,
    title: 'Settings'
  });
});

// Update store info
router.post('/settings', ensureAuthenticated, async (req, res) => {
  try {
    const { store_name, store_slogan, store_description } = req.body;
    
    Store.updateStoreInfo(
      req.session.shopifyStoreId,
      store_name,
      store_slogan,
      store_description,
      req.session.store.theme_id
    );
    
    req.session.store = Store.getById(req.session.shopifyStoreId);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating settings:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
