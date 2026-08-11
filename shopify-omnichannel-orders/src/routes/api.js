const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const syncService = require('../services/syncService');
const tiktokService = require('../services/tiktokService');
const amazonService = require('../services/amazonService');
const ebayService = require('../services/eBayService');
const etsyService = require('../services/etsyService');
const shopifyService = require('../services/shopifyService');
const config = require('../config');

// Dashboard - List all orders
router.get('/', async (req, res) => {
  try {
    const filters = {
      platform: req.query.platform || null,
      status: req.query.status || null,
      fulfillmentStatus: req.query.fulfillment_status || null,
      limit: parseInt(req.query.limit, 10) || 50,
    };

    const orders = Order.getAll(filters);
    const platformCounts = Order.getCountByPlatform();

    res.render('pages/dashboard', {
      title: 'Dashboard - Omnichannel Orders',
      orders,
      platformCounts,
      platforms: ['tiktok', 'amazon', 'ebay', 'etsy'],
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.render('pages/dashboard', {
      title: 'Dashboard - Omnichannel Orders',
      orders: [],
      platformCounts: [],
      platforms: ['tiktok', 'amazon', 'ebay', 'etsy'],
      error: error.message,
    });
  }
});

// Sync all platforms
router.post('/sync-all', async (req, res) => {
  try {
    const results = await syncService.syncAllPlatforms();
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Sync single platform
router.post('/sync/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    const result = await syncService.syncPlatform(platform);
    res.json({ success: true, result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get order details
router.get('/order/:id', async (req, res) => {
  try {
    const order = Order.getWithItems(parseInt(req.params.id, 10));
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update order tracking
router.post('/order/:id/tracking', async (req, res) => {
  try {
    const { id } = req.params;
    const { trackingNumber, trackingCompany, trackingUrl, carrierCode, shippingProviderId, carrierName } = req.body;

    const trackingData = {
      trackingNumber,
      trackingCompany,
      trackingUrl,
      carrierCode,
      shippingProviderId,
      carrierName,
    };

    const results = await syncService.updateTrackingInAllPlatforms(parseInt(id, 10), trackingData);
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Bulk process orders
router.post('/bulk-process', async (req, res) => {
  try {
    const { orderIds, action } = req.body;
    
    if (!orderIds || !Array.isArray(orderIds)) {
      return res.status(400).json({ error: 'Invalid order IDs' });
    }

    const results = [];
    for (const orderId of orderIds) {
      try {
        if (action === 'fulfill') {
          // Generate tracking or use provided
          const trackingData = req.body.trackingData || {
            trackingNumber: `TRACK${Date.now()}${orderId}`,
            trackingCompany: 'Default Carrier',
            trackingUrl: '',
          };
          const result = await syncService.updateTrackingInAllPlatforms(parseInt(orderId, 10), trackingData);
          results.push({ orderId, success: true, result });
        }
      } catch (error) {
        results.push({ orderId, success: false, error: error.message });
      }
    }

    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Monthly reports
router.get('/reports/monthly', async (req, res) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const month = parseInt(req.query.month, 10) || new Date().getMonth() + 1;

    const reports = await syncService.generateMonthlyReport(year, month);
    
    res.render('pages/reports', {
      title: 'Monthly Reports',
      reports,
      year,
      month,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Platform connections
router.get('/connections', (req, res) => {
  const db = require('../models/database');
  const stmt = db.prepare('SELECT * FROM platform_connections');
  const connections = stmt.all();

  res.render('pages/connections', {
    title: 'Platform Connections',
    connections,
    authUrls: {
      shopify: shopifyService.getAuthUrl(),
      tiktok: `https://auth.tiktok.com/oauth/authorize?client_key=${config.tiktok.appKey}&scope=user.info.basic&response_type=code&redirect_uri=${encodeURIComponent(`${config.app.url}/auth/tiktok/callback`)}`,
      amazon: `https://login.amazon.com/authorize?application_id=${config.amazon.clientId}&scope=profile&response_type=code&redirect_uri=${encodeURIComponent(`${config.app.url}/auth/amazon/callback`)}`,
      ebay: ebayService.getAuthUrl(),
      etsy: etsyService.getAuthUrl(),
    },
  });
});

module.exports = router;
