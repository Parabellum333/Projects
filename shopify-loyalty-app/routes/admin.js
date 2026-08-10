const express = require('express');
const router = express.Router();
const ShopService = require('../services/shopService');
const CustomerService = require('../services/customerService');
const LoyaltyService = require('../services/loyaltyService');
const RewardService = require('../services/rewardService');

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.shop) {
    return res.redirect('/auth/authorize?shop=' + (req.query.shop || ''));
  }
  req.shop = ShopService.getShopByDomain(req.session.shop);
  if (!req.shop) {
    return res.redirect('/');
  }
  next();
};

// Apply auth middleware to all routes
router.use(requireAuth);

// Dashboard
router.get('/dashboard', (req, res) => {
  const shopId = req.shop.id;
  
  const settings = LoyaltyService.getSettings(shopId);
  const stats = LoyaltyService.getPointsSummary(shopId);
  const topCustomers = CustomerService.getTopCustomers(shopId, 5);
  const recentActivity = LoyaltyService.getPointsActivity(shopId, 7);
  
  res.render('admin/dashboard', {
    title: 'Dashboard',
    shop: req.shop,
    settings,
    stats,
    topCustomers,
    recentActivity
  });
});

// Settings
router.get('/settings', (req, res) => {
  const shopId = req.shop.id;
  const settings = LoyaltyService.getSettings(shopId);
  
  res.render('admin/settings', {
    title: 'Loyalty Settings',
    shop: req.shop,
    settings
  });
});

router.post('/settings', (req, res) => {
  const shopId = req.shop.id;
  const { 
    points_per_dollar, 
    points_for_review, 
    points_for_referral,
    points_for_birthday,
    points_for_social_follow,
    min_points_for_reward,
    currency_name,
    active
  } = req.body;
  
  LoyaltyService.updateSettings(shopId, {
    points_per_dollar: parseFloat(points_per_dollar) || 1.0,
    points_for_review: parseInt(points_for_review) || 50,
    points_for_referral: parseInt(points_for_referral) || 100,
    points_for_birthday: parseInt(points_for_birthday) || 200,
    points_for_social_follow: parseInt(points_for_social_follow) || 30,
    min_points_for_reward: parseInt(min_points_for_reward) || 100,
    currency_name: currency_name || 'points',
    active: active === 'on' ? 1 : 0
  });
  
  res.redirect('/admin/settings?success=true');
});

// Widget Settings
router.get('/widget', (req, res) => {
  const shopId = req.shop.id;
  const WidgetService = require('../services/widgetService');
  const widgetSettings = WidgetService.getSettings(shopId);
  
  res.render('admin/widget', {
    title: 'Widget Settings',
    shop: req.shop,
    settings: widgetSettings
  });
});

router.post('/widget', (req, res) => {
  const shopId = req.shop.id;
  const WidgetService = require('../services/widgetService');
  const { 
    primary_color, 
    secondary_color, 
    position,
    show_on_homepage,
    show_on_product_pages,
    show_on_cart_page,
    custom_message,
    active
  } = req.body;
  
  WidgetService.updateSettings(shopId, {
    primary_color: primary_color || '#3b82f6',
    secondary_color: secondary_color || '#1e40af',
    position: position || 'bottom-right',
    show_on_homepage: show_on_homepage === 'on' ? 1 : 0,
    show_on_product_pages: show_on_product_pages === 'on' ? 1 : 0,
    show_on_cart_page: show_on_cart_page === 'on' ? 1 : 0,
    custom_message: custom_message || 'Earn Rewards',
    active: active === 'on' ? 1 : 0
  });
  
  res.redirect('/admin/widget?success=true');
});

// Customers
router.get('/customers', (req, res) => {
  const shopId = req.shop.id;
  const page = parseInt(req.query.page) || 1;
  const limit = 50;
  const offset = (page - 1) * limit;
  
  const customers = CustomerService.getAllCustomers(shopId, limit, offset);
  const totalCustomers = CustomerService.getTotalCustomersCount(shopId);
  const totalPages = Math.ceil(totalCustomers / limit);
  
  res.render('admin/customers', {
    title: 'Customers',
    shop: req.shop,
    customers,
    currentPage: page,
    totalPages,
    totalCustomers
  });
});

router.get('/customers/search', (req, res) => {
  const shopId = req.shop.id;
  const { q } = req.query;
  
  const customers = CustomerService.searchCustomers(shopId, q);
  
  res.render('admin/customers', {
    title: 'Search Results',
    shop: req.shop,
    customers,
    currentPage: 1,
    totalPages: 1,
    searchQuery: q
  });
});

router.get('/customers/:id', (req, res) => {
  const shopId = req.shop.id;
  const customer = CustomerService.getCustomerById(req.params.id);
  
  if (!customer || customer.shop_id !== shopId) {
    return res.status(404).render('error', { message: 'Customer not found' });
  }
  
  const pointsHistory = CustomerService.getPointsHistory(customer.id);
  const rewards = RewardService.getCustomerRewards(customer.id, shopId);
  
  res.render('admin/customer-detail', {
    title: `Customer: ${customer.email}`,
    shop: req.shop,
    customer,
    pointsHistory,
    rewards
  });
});

router.post('/customers/:id/adjust-points', (req, res) => {
  const shopId = req.shop.id;
  const { points, reason } = req.body;
  
  LoyaltyService.adjustPoints(
    parseInt(req.params.id),
    shopId,
    parseInt(points),
    reason || 'Manual adjustment'
  );
  
  res.redirect(`/admin/customers/${req.params.id}?success=true`);
});

// Rewards
router.get('/rewards', (req, res) => {
  const shopId = req.shop.id;
  const rewards = RewardService.getAllRewards(shopId, false);
  
  res.render('admin/rewards', {
    title: 'Rewards',
    shop: req.shop,
    rewards
  });
});

router.post('/rewards', (req, res) => {
  const shopId = req.shop.id;
  const { 
    name, 
    description, 
    points_required, 
    reward_type,
    discount_value,
    discount_type,
    usage_limit
  } = req.body;
  
  RewardService.createReward(
    shopId,
    name,
    description,
    parseInt(points_required),
    reward_type,
    discount_value ? parseFloat(discount_value) : null,
    discount_type,
    null, // product_id
    null, // variant_id
    usage_limit ? parseInt(usage_limit) : null
  );
  
  res.redirect('/admin/rewards?success=true');
});

router.post('/rewards/:id/toggle', (req, res) => {
  const reward = RewardService.getRewardById(req.params.id);
  if (reward) {
    RewardService.updateReward(req.params.id, { active: reward.active ? 0 : 1 });
  }
  res.redirect('/admin/rewards');
});

router.post('/rewards/:id/delete', (req, res) => {
  RewardService.deleteReward(req.params.id);
  res.redirect('/admin/rewards');
});

module.exports = router;
