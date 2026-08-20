const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { ensureAuthenticated, getShopById } = require('../middleware/auth');

// Dashboard
router.get('/dashboard', ensureAuthenticated, (req, res) => {
  const shop = getShopById(req.session.shopId);
  
  // Get recent generations
  const recentStmt = db.prepare(`
    SELECT d.*, p.product_name, p.shopify_product_id, d.created_at
    FROM descriptions d
    JOIN products p ON d.product_id = p.id
    WHERE p.shop_id = ?
    ORDER BY d.created_at DESC
    LIMIT 20
  `);
  
  const recentGenerations = recentStmt.all(req.session.shopId);
  
  res.render('dashboard', {
    shop: shop,
    recentGenerations,
    shopDomain: req.session.shop
  });
});

// Generator page
router.get('/generator', ensureAuthenticated, (req, res) => {
  res.render('generator', {
    shopDomain: req.session.shop,
    tones: [
      'Profesionist',
      'Prietenos',
      'Persuasiv',
      'Scurt (SEO)',
      'Entuziast',
      'Elegant',
      'Tehnic',
      'Emoțional',
      'Urgent',
      'Minimalist'
    ]
  });
});

// History page
router.get('/history', ensureAuthenticated, (req, res) => {
  const stmt = db.prepare(`
    SELECT d.*, p.product_name, p.shopify_product_id, d.created_at
    FROM descriptions d
    JOIN products p ON d.product_id = p.id
    WHERE p.shop_id = ?
    ORDER BY d.created_at DESC
  `);
  
  const history = stmt.all(req.session.shopId);
  
  res.render('history', {
    history,
    shopDomain: req.session.shop
  });
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/auth');
});

module.exports = router;
