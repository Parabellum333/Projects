const express = require('express');
const router = express.Router();
const shopifyService = require('../services/ShopifyService');

// Auth middleware
const requireAuth = async (req, res, next) => {
  if (!req.session.shop || !req.session.accessToken) {
    return res.redirect('/auth?shop=' + (req.query.shop || ''));
  }
  
  const session = await shopifyService.getShopSession(req.session.shop);
  if (!session) {
    return res.redirect('/auth?shop=' + req.session.shop);
  }
  
  req.shopifySession = session;
  next();
};

// GET / - Home page with product search
router.get('/', (req, res) => {
  res.render('index', { 
    title: 'Fast Shipping Supplier Finder',
    shop: req.session.shop 
  });
});

// POST /search - Search for products
router.post('/search', requireAuth, async (req, res) => {
  try {
    const { query, queryType, warehouses } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }
    
    const supplierService = require('../services/SupplierService');
    const warehouseList = warehouses ? warehouses.split(',') : ['US', 'EU', 'UK'];
    
    let searchQuery = query;
    
    // If it's a URL, extract product name
    if (queryType === 'url' || query.includes('aliexpress.com') || query.includes('http')) {
      searchQuery = extractProductNameFromUrl(query);
    }
    
    const results = await supplierService.searchProduct(searchQuery, warehouseList);
    
    // Save to search history
    const SearchHistory = require('../models/SearchHistory');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (!err && user) {
        SearchHistory.create(user.id, query, queryType || 'name', results.length, () => {});
      }
    });
    
    res.json({ success: true, results, count: results.length });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search products' });
  }
});

// GET /compare - Compare suppliers
router.get('/compare', requireAuth, (req, res) => {
  const { ids } = req.query;
  res.render('compare', { 
    title: 'Compare Suppliers',
    productIds: ids ? ids.split(',') : [],
    shop: req.session.shop 
  });
});

// POST /import - Import product to Shopify
router.post('/import', requireAuth, async (req, res) => {
  try {
    const { productId, supplierName, productName, price, shippingTime, warehouseLocation } = req.body;
    
    const productData = {
      title: productName,
      description: `Imported from ${supplierName}. Shipping: ${shippingTime} from ${warehouseLocation}`,
      vendor: supplierName,
      price: parseFloat(price),
      tags: `supplier:${supplierName}, warehouse:${warehouseLocation}`
    };
    
    const shopifyProduct = await shopifyService.createProduct(req.shopifySession, productData);
    
    // Save to imported products
    const ImportedProduct = require('../models/ImportedProduct');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (!err && user) {
        ImportedProduct.create(user.id, {
          productName,
          supplierName,
          shopifyProductId: shopifyProduct.id.toString(),
          price,
          shippingTime,
          warehouseLocation
        }, () => {});
      }
    });
    
    res.json({ 
      success: true, 
      message: 'Product imported successfully',
      shopifyProductId: shopifyProduct.id,
      shopifyUrl: `https://${req.session.shop}/admin/products/${shopifyProduct.id}`
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ error: 'Failed to import product' });
  }
});

// Helper function to extract product name from URL
function extractProductNameFromUrl(url) {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    const lastPart = pathParts[pathParts.length - 1];
    return decodeURIComponent(lastPart.replace(/-/g, ' ').replace(/\.[^/.]+$/, ''));
  } catch (e) {
    return url;
  }
}

module.exports = router;
