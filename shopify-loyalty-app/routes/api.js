const express = require('express');
const router = express.Router();
const ShopService = require('../services/shopService');
const CustomerService = require('../services/customerService');
const LoyaltyService = require('../services/loyaltyService');
const RewardService = require('../services/rewardService');

// Widget customer data endpoint
router.get('/widget/customer', (req, res) => {
  const shopDomain = req.query.shop;
  
  if (!shopDomain) {
    return res.json({ success: false, error: 'Missing shop parameter' });
  }

  const shop = ShopService.getShopByDomain(shopDomain);
  if (!shop) {
    return res.json({ success: false, error: 'Shop not found' });
  }

  // Try to identify customer from session or cookie
  // In production, this would use Shopify customer token
  const customerId = req.session?.customerId;
  
  if (!customerId) {
    return res.json({ success: true, customer: null });
  }

  const customer = CustomerService.getCustomerById(customerId);
  if (!customer || customer.shop_id !== shop.id) {
    return res.json({ success: true, customer: null });
  }

  const rewards = RewardService.getActiveCustomerRewards(customer.id, shop.id);
  
  res.json({
    success: true,
    customer: {
      id: customer.id,
      email: customer.email,
      firstName: customer.first_name,
      lastName: customer.last_name,
      total_points: customer.total_points,
      lifetime_points: customer.lifetime_points,
      tier: customer.tier,
      rewards: rewards.map(r => ({
        id: r.id,
        name: r.reward_name,
        points_required: r.points_required,
        reward_type: r.reward_type
      }))
    }
  });
});

// Widget redeem endpoint
router.post('/widget/redeem', (req, res) => {
  const { rewardId, customerId } = req.body;
  
  if (!rewardId || !customerId) {
    return res.status(400).json({ success: false, error: 'Missing parameters' });
  }

  const customer = CustomerService.getCustomerById(customerId);
  if (!customer) {
    return res.status(404).json({ success: false, error: 'Customer not found' });
  }

  const result = RewardService.redeemReward(customerId, customer.shop_id, parseInt(rewardId));
  
  if (result.success) {
    res.json({ 
      success: true, 
      code: result.code,
      expiresAt: result.expiresAt 
    });
  } else {
    res.status(400).json({ success: false, error: result.error });
  }
});

// Webhook: Order created - award points
router.post('/webhooks/orders/create', async (req, res) => {
  const order = req.body;
  
  try {
    const shop = ShopService.getShopByDomain(req.headers['x-shopify-shop-domain']);
    if (!shop) {
      return res.status(200).send('OK - Shop not found');
    }

    const settings = LoyaltyService.getSettings(shop.id);
    if (!settings || !settings.active) {
      return res.status(200).send('OK - Loyalty inactive');
    }

    // Find or create customer
    let customer = CustomerService.getCustomerByShopifyId(shop.id, order.customer?.id);
    
    if (!customer && order.customer) {
      CustomerService.createCustomer(
        shop.id,
        order.customer.id,
        order.customer.email,
        order.customer.first_name,
        order.customer.last_name
      );
      customer = CustomerService.getCustomerByShopifyId(shop.id, order.customer.id);
      
      // Award signup bonus
      LoyaltyService.awardSignupBonus(customer.id, shop.id);
    }

    if (customer) {
      // Award points for purchase
      const orderTotal = parseFloat(order.total_price);
      LoyaltyService.awardPointsForPurchase(customer.id, shop.id, orderTotal, order.id);
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Order webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

// Webhook: Customer created
router.post('/webhooks/customers/create', async (req, res) => {
  const customerData = req.body;
  
  try {
    const shop = ShopService.getShopByDomain(req.headers['x-shopify-shop-domain']);
    if (!shop) {
      return res.status(200).send('OK');
    }

    CustomerService.createCustomer(
      shop.id,
      customerData.id,
      customerData.email,
      customerData.first_name,
      customerData.last_name
    );

    const customer = CustomerService.getCustomerByShopifyId(shop.id, customerData.id);
    
    // Award signup bonus
    if (customer) {
      LoyaltyService.awardSignupBonus(customer.id, shop.id);
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Customer webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

// Manual points adjustment API
router.post('/customers/:customerId/points', (req, res) => {
  const { customerId } = req.params;
  const { shopId, points, reason } = req.body;
  
  try {
    const result = LoyaltyService.adjustPoints(
      parseInt(customerId),
      parseInt(shopId),
      parseInt(points),
      reason || 'API adjustment'
    );
    
    res.json({ success: true, transactionId: result.lastInsertRowid });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get customer points balance
router.get('/customers/:customerId/balance', (req, res) => {
  const { customerId } = req.params;
  
  try {
    const customer = CustomerService.getCustomerById(parseInt(customerId));
    
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    res.json({
      success: true,
      customer: {
        id: customer.id,
        email: customer.email,
        total_points: customer.total_points,
        lifetime_points: customer.lifetime_points,
        tier: customer.tier
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
