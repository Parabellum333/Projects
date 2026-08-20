const express = require('express');
const router = express.Router();
const ShopifyService = require('../services/ShopifyService');
const Cart = require('../models/Cart');
const Shop = require('../models/Shop');

// Webhook handler for cart updates
router.post('/cart/update', async (req, res) => {
  try {
    // Verify HMAC signature
    const isValid = await ShopifyService.verifyHMAC(req.headers, JSON.stringify(req.body));
    
    if (!isValid) {
      console.log('Invalid webhook signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const cartData = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');

    if (!shopDomain) {
      return res.status(400).json({ error: 'Missing shop domain' });
    }

    // Get shop from database
    const shop = await Shop.findByDomain(shopDomain);

    if (!shop) {
      console.log('Shop not found:', shopDomain);
      return res.status(404).json({ error: 'Shop not registered' });
    }

    // Handle cart update
    await ShopifyService.handleCartUpdate(shop.id, cartData);

    console.log(`Cart ${cartData.id} processed for shop ${shopDomain}`);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing cart webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

// Webhook handler for checkout creation
router.post('/checkout/create', async (req, res) => {
  try {
    const isValid = await ShopifyService.verifyHMAC(req.headers, JSON.stringify(req.body));
    
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const checkoutData = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    const shop = await Shop.findByDomain(shopDomain);

    if (shop && checkoutData.id) {
      // Mark cart as recovered when checkout is created
      await ShopifyService.markCartAsRecovered(checkoutData.id);
      console.log(`Checkout ${checkoutData.id} marked as recovered`);
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing checkout webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

// Webhook handler for order creation
router.post('/order/create', async (req, res) => {
  try {
    const isValid = await ShopifyService.verifyHMAC(req.headers, JSON.stringify(req.body));
    
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const orderData = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    const shop = await Shop.findByDomain(shopDomain);

    if (shop && orderData.cart_token) {
      // Mark cart as recovered when order is created
      await ShopifyService.markCartAsRecovered(orderData.cart_token);
      console.log(`Order ${orderData.id} created, cart ${orderData.cart_token} marked as recovered`);
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing order webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
