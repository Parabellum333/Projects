const express = require('express');
const router = express.Router();
const SubscriptionModel = require('../models/Subscription');
const CustomerModel = require('../models/Customer');
const ShopModel = require('../models/Shop');
const SubscriptionService = require('../services/SubscriptionService');

// Customer portal - requires customer ID from URL parameter
router.get('/', async (req, res) => {
  const { customerId, shop } = req.query;
  
  if (!customerId || !shop) {
    return res.render('portal/login', { error: 'Customer ID and shop are required' });
  }
  
  try {
    // Find the shop
    const shopRecord = await ShopModel.findByDomain(shop);
    if (!shopRecord) {
      return res.status(404).send('Shop not found');
    }
    
    // Get customer subscriptions
    const subscriptions = await SubscriptionModel.findByCustomerId(customerId);
    
    // Get customer info
    let customer = await CustomerModel.findByShopifyId(customerId);
    
    res.render('portal/dashboard', {
      customer,
      subscriptions,
      shop,
      customerId,
    });
  } catch (error) {
    console.error('Portal dashboard error:', error);
    res.status(500).send('Error loading portal');
  }
});

// View subscription details
router.get('/subscription/:id', async (req, res) => {
  const { customerId } = req.query;
  const { id } = req.params;
  
  try {
    const subscription = await SubscriptionModel.findById(id);
    
    if (!subscription || subscription.customer_id !== customerId) {
      return res.status(404).send('Subscription not found');
    }
    
    const logs = await SubscriptionModel.getLogs(id);
    
    res.render('portal/subscription-detail', {
      subscription,
      logs,
      customerId,
      shop: req.query.shop,
    });
  } catch (error) {
    console.error('Subscription detail error:', error);
    res.status(500).send('Error loading subscription');
  }
});

// Pause subscription
router.post('/subscription/:id/pause', async (req, res) => {
  const { customerId } = req.query;
  const { id } = req.params;
  
  try {
    const subscription = await SubscriptionModel.findById(id);
    
    if (!subscription || subscription.customer_id !== customerId) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    
    const shop = await ShopModel.findById(subscription.shop_id);
    await SubscriptionService.pauseSubscription(id, shop.shop_domain, shop.access_token);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Pause subscription error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Resume subscription
router.post('/subscription/:id/resume', async (req, res) => {
  const { customerId } = req.query;
  const { id } = req.params;
  
  try {
    const subscription = await SubscriptionModel.findById(id);
    
    if (!subscription || subscription.customer_id !== customerId) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    
    const shop = await ShopModel.findById(subscription.shop_id);
    await SubscriptionService.resumeSubscription(id, shop.shop_domain, shop.access_token);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Resume subscription error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Cancel subscription
router.post('/subscription/:id/cancel', async (req, res) => {
  const { customerId } = req.query;
  const { id } = req.params;
  
  try {
    const subscription = await SubscriptionModel.findById(id);
    
    if (!subscription || subscription.customer_id !== customerId) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    
    const shop = await ShopModel.findById(subscription.shop_id);
    await SubscriptionService.cancelSubscription(id, shop.shop_domain, shop.access_token);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update frequency
router.post('/subscription/:id/frequency', async (req, res) => {
  const { customerId } = req.query;
  const { id } = req.params;
  const { frequency } = req.body;
  
  try {
    const subscription = await SubscriptionModel.findById(id);
    
    if (!subscription || subscription.customer_id !== customerId) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    
    const shop = await ShopModel.findById(subscription.shop_id);
    await SubscriptionService.updateFrequency(id, frequency, shop.shop_domain, shop.access_token);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Update frequency error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
