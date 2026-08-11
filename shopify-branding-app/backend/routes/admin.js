const express = require('express');
const router = express.Router();
const { getDb } = require('../models/database');

/**
 * Middleware to check authentication
 */
function requireAuth(req, res, next) {
  if (!req.session.shopifyAccessToken) {
    return res.redirect('/auth?shop=' + (req.session.shop || ''));
  }
  next();
}

// Apply auth middleware to all routes
router.use(requireAuth);

/**
 * GET /admin/dashboard - Main dashboard
 */
router.get('/dashboard', async (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    
    // Get branding settings
    const brandingStmt = db.prepare('SELECT * FROM branding_settings WHERE shop_id = ?');
    const branding = brandingStmt.get(shopId);
    
    // Get recent orders
    const ordersStmt = db.prepare('SELECT * FROM orders WHERE shop_id = ? ORDER BY created_at DESC LIMIT 10');
    const recentOrders = ordersStmt.all(shopId);
    
    // Get statistics
    const totalOrdersStmt = db.prepare('SELECT COUNT(*) as count FROM orders WHERE shop_id = ?');
    const totalOrders = totalOrdersStmt.get(shopId);
    
    const pendingOrdersStmt = db.prepare('SELECT COUNT(*) as count FROM orders WHERE shop_id = ? AND status = ?');
    const pendingOrders = pendingOrdersStmt.get(shopId, 'pending');
    
    const sentToSupplierStmt = db.prepare('SELECT COUNT(*) as count FROM orders WHERE shop_id = ? AND sent_to_supplier = ?');
    const sentToSupplier = sentToSupplierStmt.get(shopId, 1);
    
    res.render('pages/dashboard', {
      title: 'Dashboard',
      shop: shopId,
      branding: branding || null,
      recentOrders: recentOrders || [],
      stats: {
        total: totalOrders.count,
        pending: pendingOrders.count,
        sent: sentToSupplier.count
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('pages/dashboard', {
      title: 'Dashboard',
      shop: req.session.shop,
      branding: null,
      recentOrders: [],
      stats: { total: 0, pending: 0, sent: 0 },
      error: error.message
    });
  }
});

/**
 * GET /admin - Redirect to dashboard
 */
router.get('/', (req, res) => {
  res.redirect('/admin/dashboard');
});

module.exports = router;
