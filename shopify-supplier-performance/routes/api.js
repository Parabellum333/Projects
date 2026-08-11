const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const Order = require('../models/Order');

// Sync orders from Shopify
router.get('/sync-orders', async (req, res) => {
  try {
    const shopDomain = req.session.shop || req.query.shop;
    const shop = Shop.findByDomain(shopDomain);
    
    if (!shop) {
      return res.status(401).json({ error: 'Shop not authenticated' });
    }
    
    const session = {
      shop: shopDomain,
      accessToken: shop.access_token,
    };
    
    const client = new shopify.clients.Rest({ session });
    
    // Fetch orders from Shopify
    const response = await client.get({
      path: 'orders',
      query: {
        limit: 250,
        status: 'any'
      }
    });
    
    const shopifyOrders = response.body.orders;
    
    // Import orders
    const imported = Order.importFromShopify(shop.id, shopifyOrders, null);
    
    res.json({
      success: true,
      message: `${imported} comenzi importate cu succes`,
      imported
    });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ 
      error: 'Failed to sync orders',
      message: error.message 
    });
  }
});

module.exports = router;
