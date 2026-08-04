const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const EmailTemplate = require('../models/EmailTemplate');
const SMSTemplate = require('../models/SMSTemplate');
const Shop = require('../models/Shop');

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.session.shopId) {
    return res.redirect('/auth/shopify?shop=' + (req.query.shop || ''));
  }
  next();
};

// Dashboard
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const stats = await Cart.getStats(req.session.shopId);
    const shop = await Shop.findById(req.session.shopId);
    
    res.render('pages/dashboard', {
      shop,
      stats: stats || { total_carts: 0, recovered_carts: 0, recovered_value: 0, total_value: 0 },
      activeTab: 'dashboard'
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('pages/error', { message: 'Error loading dashboard', error: error.message });
  }
});

// Carts list
router.get('/carts', requireAuth, async (req, res) => {
  try {
    const carts = await Cart.getAllCarts(req.session.shopId);
    
    // Parse items for each cart
    const cartsWithItems = carts.map(cart => ({
      ...cart,
      items: JSON.parse(cart.items || '[]')
    }));

    res.render('pages/carts', {
      carts: cartsWithItems,
      activeTab: 'carts'
    });
  } catch (error) {
    console.error('Carts error:', error);
    res.render('pages/error', { message: 'Error loading carts', error: error.message });
  }
});

// Email templates
router.get('/email-templates', requireAuth, async (req, res) => {
  try {
    const templates = await EmailTemplate.findByShopId(req.session.shopId);
    res.render('pages/email-templates', {
      templates,
      activeTab: 'email-templates'
    });
  } catch (error) {
    console.error('Email templates error:', error);
    res.render('pages/error', { message: 'Error loading email templates', error: error.message });
  }
});

// Edit email template
router.get('/email-templates/:id/edit', requireAuth, async (req, res) => {
  try {
    const template = await EmailTemplate.findById(req.params.id);
    if (!template || template.shop_id !== req.session.shopId) {
      return res.status(404).render('pages/error', { message: 'Template not found' });
    }
    res.render('pages/edit-email-template', { template, activeTab: 'email-templates' });
  } catch (error) {
    console.error('Edit template error:', error);
    res.render('pages/error', { message: 'Error loading template', error: error.message });
  }
});

// Update email template
router.post('/email-templates/:id', requireAuth, async (req, res) => {
  try {
    const { subject, body, enabled } = req.body;
    const template = await EmailTemplate.findById(req.params.id);
    
    if (!template || template.shop_id !== req.session.shopId) {
      return res.status(404).json({ error: 'Template not found' });
    }

    await EmailTemplate.update(req.params.id, {
      subject,
      body,
      enabled: enabled === 'on' ? 1 : 0
    });

    res.redirect('/admin/email-templates');
  } catch (error) {
    console.error('Update template error:', error);
    res.status(500).json({ error: error.message });
  }
});

// SMS templates
router.get('/sms-templates', requireAuth, async (req, res) => {
  try {
    const templates = await SMSTemplate.findByShopId(req.session.shopId);
    res.render('pages/sms-templates', {
      templates,
      activeTab: 'sms-templates'
    });
  } catch (error) {
    console.error('SMS templates error:', error);
    res.render('pages/error', { message: 'Error loading SMS templates', error: error.message });
  }
});

// Edit SMS template
router.get('/sms-templates/:id/edit', requireAuth, async (req, res) => {
  try {
    const template = await SMSTemplate.findById(req.params.id);
    if (!template || template.shop_id !== req.session.shopId) {
      return res.status(404).render('pages/error', { message: 'Template not found' });
    }
    res.render('pages/edit-sms-template', { template, activeTab: 'sms-templates' });
  } catch (error) {
    console.error('Edit SMS template error:', error);
    res.render('pages/error', { message: 'Error loading template', error: error.message });
  }
});

// Update SMS template
router.post('/sms-templates/:id', requireAuth, async (req, res) => {
  try {
    const { body, enabled } = req.body;
    const template = await SMSTemplate.findById(req.params.id);
    
    if (!template || template.shop_id !== req.session.shopId) {
      return res.status(404).json({ error: 'Template not found' });
    }

    await SMSTemplate.update(req.params.id, {
      body,
      enabled: enabled === 'on' ? 1 : 0
    });

    res.redirect('/admin/sms-templates');
  } catch (error) {
    console.error('Update SMS template error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Settings
router.get('/settings', requireAuth, async (req, res) => {
  try {
    const shop = await Shop.findById(req.session.shopId);
    res.render('pages/settings', {
      shop,
      activeTab: 'settings'
    });
  } catch (error) {
    console.error('Settings error:', error);
    res.render('pages/error', { message: 'Error loading settings', error: error.message });
  }
});

module.exports = router;
