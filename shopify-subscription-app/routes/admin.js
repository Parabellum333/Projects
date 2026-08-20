const express = require('express');
const router = express.Router();
const { authMiddleware, ensureShopSession } = require('../middleware/auth');
const ShopifyService = require('../services/ShopifyService');
const SubscriptionProductModel = require('../models/SubscriptionProduct');
const SubscriptionModel = require('../models/Subscription');
const ShopModel = require('../models/Shop');

// Apply authentication to all routes
router.use(authMiddleware);
router.use(ensureShopSession);

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const shop = req.shop;
    const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);
    
    // Get active subscriptions
    const subscriptions = await SubscriptionModel.getActiveByShop(shop.id);
    
    // Calculate MRR
    const SubscriptionService = require('../services/SubscriptionService');
    const mrr = await SubscriptionService.calculateMRR(shop.id);
    
    // Get subscription products
    const subProducts = await SubscriptionProductModel.findByShopId(shop.id);
    
    res.render('admin/dashboard', {
      shop: shop.shop_domain,
      subscriptions,
      mrr,
      subProducts,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).send('Error loading dashboard');
  }
});

// Products management
router.get('/products', async (req, res) => {
  try {
    const shop = req.shop;
    const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);
    
    // Get all products from Shopify
    const products = await shopifyService.getProducts();
    
    // Get enabled subscription products
    const subProducts = await SubscriptionProductModel.findByShopId(shop.id);
    const subProductIds = subProducts.map(p => p.product_id);
    
    res.render('admin/products', {
      shop: shop.shop_domain,
      products,
      subProductIds,
      subProductsMap: subProducts.reduce((acc, p) => {
        acc[p.product_id] = p;
        return acc;
      }, {}),
    });
  } catch (error) {
    console.error('Products error:', error);
    res.status(500).send('Error loading products');
  }
});

// Enable subscription for a product
router.post('/products/:productId/enable', async (req, res) => {
  try {
    const shop = req.shop;
    const { productId } = req.params;
    const { variantId, discountPercent, frequencies } = req.body;
    
    await SubscriptionProductModel.create({
      shop_id: shop.id,
      product_id: productId,
      variant_id: variantId,
      discount_percent: parseInt(discountPercent) || 10,
      frequencies: frequencies || 'weekly,bimonthly,monthly',
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Enable product error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Disable subscription for a product
router.post('/products/:productId/disable', async (req, res) => {
  try {
    const { productId } = req.params;
    await SubscriptionProductModel.updateEnabled(productId, false);
    res.json({ success: true });
  } catch (error) {
    console.error('Disable product error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Subscriptions list
router.get('/subscriptions', async (req, res) => {
  try {
    const shop = req.shop;
    const subscriptions = await SubscriptionModel.findByShopId(shop.id);
    
    res.render('admin/subscriptions', {
      shop: shop.shop_domain,
      subscriptions,
    });
  } catch (error) {
    console.error('Subscriptions error:', error);
    res.status(500).send('Error loading subscriptions');
  }
});

// View single subscription
router.get('/subscriptions/:id', async (req, res) => {
  try {
    const shop = req.shop;
    const subscription = await SubscriptionModel.findById(req.params.id);
    
    if (!subscription || subscription.shop_id !== shop.id) {
      return res.status(404).send('Subscription not found');
    }
    
    const logs = await SubscriptionModel.getLogs(subscription.id);
    
    res.render('admin/subscription-detail', {
      shop: shop.shop_domain,
      subscription,
      logs,
    });
  } catch (error) {
    console.error('Subscription detail error:', error);
    res.status(500).send('Error loading subscription');
  }
});

// Cancel subscription
router.post('/subscriptions/:id/cancel', async (req, res) => {
  try {
    const shop = req.shop;
    const subscription = await SubscriptionModel.findById(req.params.id);
    
    if (!subscription || subscription.shop_id !== shop.id) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    
    const SubscriptionService = require('../services/SubscriptionService');
    await SubscriptionService.cancelSubscription(
      subscription.id, 
      shop.shop_domain, 
      shop.access_token
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
