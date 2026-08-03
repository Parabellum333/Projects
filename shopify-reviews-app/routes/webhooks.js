const express = require('express');
const router = express.Router();
const { verifyAuth } = require('../middleware/auth');
const Shop = require('../models/Shop');
const EmailQueue = require('../models/EmailQueue');
const { sendReviewRequest } = require('../config/email');
const shopify = require('../config/shopify');

/**
 * POST /webhooks/orders/create - Handle new order (for future use)
 */
router.post('/orders/create', async (req, res) => {
  try {
    const order = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    
    console.log('Order created webhook received for:', shopDomain);
    
    // We don't schedule emails here - we wait for fulfillment
    res.status(200).send('OK');
  } catch (error) {
    console.error('Order create webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

/**
 * POST /webhooks/orders/fulfilled - Handle fulfilled order (schedule review email)
 */
router.post('/orders/fulfilled', async (req, res) => {
  try {
    const order = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    
    console.log('Order fulfilled webhook received for:', shopDomain);
    
    const shopRecord = Shop.findByDomain(shopDomain.replace('.myshopify.com', ''));
    if (!shopRecord) {
      return res.status(200).send('OK - Shop not found');
    }
    
    // Get app settings
    const AppSettings = require('../models/AppSettings');
    const settings = AppSettings.findByShopId(shopRecord.id) || AppSettings.getDefaults();
    
    // Schedule emails for each line item
    for (const lineItem of order.line_items || []) {
      if (!lineItem.product_id) continue;
      
      // Calculate scheduled date (now + delay days)
      const scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + (settings.email_delay_days || 7));
      
      // Add to email queue
      EmailQueue.add({
        shop_id: shopRecord.id,
        order_id: order.id.toString(),
        customer_email: order.email,
        customer_name: `${order.customer?.first_name || ''} ${order.customer?.last_name || ''}`.trim(),
        product_id: lineItem.product_id.toString(),
        product_title: lineItem.title,
        scheduled_for: scheduledDate.toISOString().split('T')[0],
      });
    }
    
    console.log(`Scheduled review emails for order ${order.id}`);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Order fulfilled webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

/**
 * POST /webhooks/app/uninstalled - Handle app uninstallation
 */
router.post('/app/uninstalled', async (req, res) => {
  try {
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    
    console.log('App uninstalled webhook received for:', shopDomain);
    
    if (shopDomain) {
      Shop.delete(shopDomain.replace('.myshopify.com', ''));
      console.log(`Removed shop ${shopDomain} from database`);
    }
    
    res.status(200).send('OK');
  } catch (error) {
    console.error('App uninstall webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

/**
 * GET /webhooks/register - Register webhooks with Shopify (admin action)
 */
router.get('/register', verifyAuth, async (req, res) => {
  try {
    const session = await shopify.session.fromSession({
      id: req.shop.shop_domain,
      state: '',
      isOnline: false,
      scope: req.shop.scope,
      expires: undefined,
      accessToken: req.shop.access_token,
    });

    const client = new shopify.clients.Rest({ session });
    
    const webhooksToRegister = [
      { topic: 'ORDERS_FULFILLED', address: `${process.env.APP_URL}/webhooks/orders/fulfilled` },
      { topic: 'APP_UNINSTALLED', address: `${process.env.APP_URL}/webhooks/app/uninstalled` },
    ];
    
    const results = [];
    
    for (const webhook of webhooksToRegister) {
      try {
        const response = await client.post({
          path: 'webhooks',
          data: {
            webhook: webhook,
          },
        });
        results.push({ topic: webhook.topic, success: true });
      } catch (error) {
        console.error(`Failed to register ${webhook.topic}:`, error.message);
        results.push({ topic: webhook.topic, success: false, error: error.message });
      }
    }
    
    res.json({
      success: true,
      message: 'Webhook registration completed',
      results,
    });
  } catch (error) {
    console.error('Register webhooks error:', error);
    res.status(500).json({ error: 'Error registering webhooks' });
  }
});

module.exports = router;
