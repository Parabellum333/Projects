const express = require('express');
const router = express.Router();
const Shop = require('../models/Shop');
const ShopifyService = require('../services/ShopifyService');

// Auth middleware
const requireAuth = (req, res, next) => {
  if (!req.session.shopId) {
    return res.redirect('/auth/shopify');
  }
  req.shop = Shop.findById(req.session.shopId);
  if (!req.shop) {
    req.session.destroy();
    return res.redirect('/auth/shopify');
  }
  next();
};

// Home route - redirect to dashboard or auth
router.get('/', (req, res) => {
  if (req.session.shopId) {
    return res.redirect('/admin/dashboard');
  }
  res.render('index', { title: 'Multi-Platform Product Importer' });
});

// Initiate Shopify OAuth
router.get('/auth/shopify', (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.render('auth/shopify-login', { 
      title: 'Connect Shopify Store',
      error: null 
    });
  }

  const callbackUrl = '/auth/shopify/callback';
  const authUrl = ShopifyService.getAuthUrl(shop, callbackUrl);
  
  res.redirect(authUrl);
});

// Shopify OAuth callback
router.get('/auth/shopify/callback', async (req, res) => {
  try {
    const { shop, code } = req.query;

    if (!shop || !code) {
      return res.status(400).render('error', { 
        message: 'Invalid authentication response' 
      });
    }

    const result = await ShopifyService.validateAuthCode(code, shop);

    if (!result.success) {
      return res.status(400).render('error', { 
        message: `Authentication failed: ${result.error}` 
      });
    }

    const { session } = result;
    
    // Save shop to database
    Shop.createOrUpdate(session.shop, session.accessToken, session.scope);
    
    // Get shop ID for session
    const shopRecord = Shop.findByDomain(session.shop);
    
    // Set session
    req.session.shopId = shopRecord.id;
    req.session.shopDomain = session.shop;

    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Auth callback error:', error);
    res.status(500).render('error', { 
      message: 'Authentication failed. Please try again.' 
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

module.exports = { router, requireAuth };
