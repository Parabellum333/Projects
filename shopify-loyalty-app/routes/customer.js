const express = require('express');
const router = express.Router();
const ShopService = require('../services/shopService');
const CustomerService = require('../services/customerService');
const LoyaltyService = require('../services/loyaltyService');
const RewardService = require('../services/rewardService');

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.customerId) {
    return res.redirect('/customer/login');
  }
  req.customer = CustomerService.getCustomerById(req.session.customerId);
  if (!req.customer) {
    req.session.destroy();
    return res.redirect('/customer/login');
  }
  next();
};

// Login page
router.get('/login', (req, res) => {
  res.render('customer/login', {
    title: 'Sign In',
    shop: req.query.shop,
    error: req.query.error
  });
});

// Login handler - authenticate with Shopify customer account
router.post('/login', async (req, res) => {
  const { email, shop } = req.body;
  
  if (!email || !shop) {
    return res.redirect('/customer/login?error=Missing credentials');
  }

  try {
    // Find customer in our database
    const customer = CustomerService.getCustomerByEmail(shop.toLowerCase(), email.toLowerCase());
    
    if (!customer) {
      return res.redirect('/customer/login?error=Customer not found');
    }

    // Store customer session
    req.session.customerId = customer.id;
    req.session.shopDomain = shop.toLowerCase();

    res.redirect('/customer/portal');
  } catch (error) {
    console.error('Login error:', error);
    res.redirect('/customer/login?error=Login failed');
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error('Logout error:', err);
    res.redirect('/customer/login');
  });
});

// Customer Portal (protected)
router.get('/portal', requireAuth, (req, res) => {
  const shopId = req.customer.shop_id;
  
  const pointsHistory = CustomerService.getPointsHistory(req.customer.id, 20);
  const availableRewards = RewardService.getAllRewards(shopId);
  const redeemedRewards = RewardService.getActiveCustomerRewards(req.customer.id, shopId);
  const settings = LoyaltyService.getSettings(shopId);
  
  res.render('customer/portal', {
    title: 'My Rewards',
    customer: req.customer,
    pointsHistory,
    availableRewards,
    redeemedRewards,
    settings
  });
});

// Redeem reward
router.post('/redeem', requireAuth, (req, res) => {
  const { rewardId } = req.body;
  const shopId = req.customer.shop_id;
  
  const result = RewardService.redeemReward(req.customer.id, shopId, parseInt(rewardId));
  
  if (result.success) {
    res.json({ success: true, code: result.code, expiresAt: result.expiresAt });
  } else {
    res.status(400).json({ success: false, error: result.error });
  }
});

// Referral program
router.get('/referrals', requireAuth, (req, res) => {
  const shopId = req.customer.shop_id;
  
  // Generate referral code/link
  const referralCode = Buffer.from(`${req.customer.id}-${Date.now()}`).toString('base64');
  const referralLink = `${process.env.APP_URL}/referral/${referralCode}`;
  
  // Get referral stats from database
  const db = require('../database/init');
  const referrals = db.prepare(`
    SELECT * FROM referrals 
    WHERE referrer_customer_id = ? AND shop_id = ?
    ORDER BY created_at DESC
  `).all(req.customer.id, shopId);
  
  res.render('customer/referrals', {
    title: 'Refer Friends',
    customer: req.customer,
    referralLink,
    referrals
  });
});

router.post('/refer', requireAuth, (req, res) => {
  const { referee_email } = req.body;
  const shopId = req.customer.shop_id;
  
  const db = require('../database/init');
  
  // Create referral record
  db.prepare(`
    INSERT INTO referrals (referrer_customer_id, referee_email, shop_id)
    VALUES (?, ?, ?)
  `).run(req.customer.id, referee_email, shopId);
  
  res.json({ success: true, message: 'Referral invitation sent!' });
});

// Birthday setup
router.post('/birthday', requireAuth, (req, res) => {
  const { birthday } = req.body;
  
  CustomerService.setCustomerBirthday(req.customer.id, birthday);
  
  res.json({ success: true, message: 'Birthday updated!' });
});

module.exports = router;
