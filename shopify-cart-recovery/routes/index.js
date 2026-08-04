const express = require('express');
const router = express.Router();
const Shop = require('../models/shop');
const Cart = require('../models/cart');
const EmailTemplate = require('../models/email_template');
const SMSTemplate = require('../models/sms_template');
const ShopifyAuth = require('../middleware/shopify_auth');

// Auth routes
router.get('/', (req, res) => {
  const shop = req.query.shop;
  if (!shop) {
    return res.render('auth/start', { error: null });
  }
  res.redirect(`/auth/install?shop=${shop}`);
});

router.get('/install', ShopifyAuth.beginAuth);

router.get('/callback', ShopifyAuth.handleCallback);

// Admin dashboard routes
router.get('/admin/dashboard', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const shop = req.shop;
    const stats = await Cart.getStats(shop.id);
    const recentCarts = await Cart.findByShopId(shop.id, { limit: 10 });
    
    res.render('admin/dashboard', {
      shop,
      stats,
      recentCarts,
      title: 'Dashboard'
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.status(500).send('Error loading dashboard');
  }
});

// Carts management
router.get('/admin/carts', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const shop = req.shop;
    const status = req.query.status || 'all';
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const offset = (page - 1) * limit;

    const options = { limit, offset };
    if (status !== 'all') {
      options.status = status;
    }

    const carts = await Cart.findByShopId(shop.id, options);
    const totalResult = await new Promise((resolve, reject) => {
      const db = require('../models/database');
      let query = 'SELECT COUNT(*) as count FROM carts WHERE shop_id = ?';
      const params = [shop.id];
      if (status !== 'all') {
        query += ' AND status = ?';
        params.push(status);
      }
      db.get(query, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    res.render('admin/carts', {
      shop,
      carts,
      currentPage: page,
      totalPages: Math.ceil(totalResult.count / limit),
      currentStatus: status,
      title: 'Abandoned Carts'
    });
  } catch (error) {
    console.error('Error loading carts:', error);
    res.status(500).send('Error loading carts');
  }
});

router.post('/admin/carts/:id/recover', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const cartId = req.params.id;
    await Cart.updateStatus(cartId, 'recovered');
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Email templates management
router.get('/admin/email-templates', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const shop = req.shop;
    const templates = await EmailTemplate.findByShopId(shop.id);
    
    res.render('admin/email_templates', {
      shop,
      templates,
      title: 'Email Templates'
    });
  } catch (error) {
    console.error('Error loading email templates:', error);
    res.status(500).send('Error loading email templates');
  }
});

router.get('/admin/email-templates/new', ShopifyAuth.verifyRequest, (req, res) => {
  res.render('admin/email_template_form', {
    shop: req.shop,
    template: null,
    title: 'New Email Template'
  });
});

router.post('/admin/email-templates', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const shop = req.shop;
    const { template_type, subject, body, delay_hours, is_active } = req.body;
    
    await EmailTemplate.create(shop.id, {
      template_type,
      subject,
      body,
      delay_hours: parseInt(delay_hours),
      is_active: is_active ? 1 : 0
    });
    
    res.redirect('/admin/email-templates');
  } catch (error) {
    console.error('Error creating email template:', error);
    res.status(500).send('Error creating email template');
  }
});

router.get('/admin/email-templates/:id/edit', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const shop = req.shop;
    const template = await EmailTemplate.findById(req.params.id);
    
    if (!template || template.shop_id !== shop.id) {
      return res.status(404).send('Template not found');
    }
    
    res.render('admin/email_template_form', {
      shop,
      template,
      title: 'Edit Email Template'
    });
  } catch (error) {
    console.error('Error loading email template:', error);
    res.status(500).send('Error loading email template');
  }
});

router.post('/admin/email-templates/:id', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const { subject, body, delay_hours, is_active } = req.body;
    
    await EmailTemplate.update(req.params.id, {
      subject,
      body,
      delay_hours: parseInt(delay_hours),
      is_active: is_active ? 1 : 0
    });
    
    res.redirect('/admin/email-templates');
  } catch (error) {
    console.error('Error updating email template:', error);
    res.status(500).send('Error updating email template');
  }
});

router.post('/admin/email-templates/:id/delete', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    await EmailTemplate.delete(req.params.id);
    res.redirect('/admin/email-templates');
  } catch (error) {
    console.error('Error deleting email template:', error);
    res.status(500).send('Error deleting email template');
  }
});

// SMS templates management
router.get('/admin/sms-templates', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const shop = req.shop;
    const templates = await SMSTemplate.findByShopId(shop.id);
    
    res.render('admin/sms_templates', {
      shop,
      templates,
      title: 'SMS Templates'
    });
  } catch (error) {
    console.error('Error loading SMS templates:', error);
    res.status(500).send('Error loading SMS templates');
  }
});

router.post('/admin/sms-templates/:id', ShopifyAuth.verifyRequest, async (req, res) => {
  try {
    const { message, delay_hours, is_active } = req.body;
    
    await SMSTemplate.update(req.params.id, {
      message,
      delay_hours: parseInt(delay_hours),
      is_active: is_active ? 1 : 0
    });
    
    res.redirect('/admin/sms-templates');
  } catch (error) {
    console.error('Error updating SMS template:', error);
    res.status(500).send('Error updating SMS template');
  }
});

// Settings
router.get('/admin/settings', ShopifyAuth.verifyRequest, async (req, res) => {
  res.render('admin/settings', {
    shop: req.shop,
    title: 'Settings'
  });
});

module.exports = router;
