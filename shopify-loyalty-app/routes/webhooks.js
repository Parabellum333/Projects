const express = require('express');
const router = express.Router();
const ShopService = require('../services/shopService');

// Webhook verification middleware
const verifyWebhook = (req, res, next) => {
  const hmacHeader = req.headers['x-shopify-hmac-sha256'];
  
  if (!hmacHeader) {
    return res.status(401).send('Missing HMAC header');
  }

  const crypto = require('crypto');
  const body = JSON.stringify(req.body);
  const secret = process.env.SHOPIFY_API_SECRET;
  
  const generatedHmac = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('base64');

  if (generatedHmac !== hmacHeader) {
    return res.status(401).send('Invalid HMAC');
  }

  next();
};

// Apply webhook verification to all routes
router.use(verifyWebhook);

// Orders/create webhook
router.post('/orders/create', async (req, res) => {
  const order = req.body;
  const shopDomain = req.headers['x-shopify-shop-domain'];
  
  try {
    const LoyaltyService = require('../services/loyaltyService');
    const CustomerService = require('../services/customerService');
    
    const shop = ShopService.getShopByDomain(shopDomain);
    if (!shop) {
      return res.status(200).send('OK - Shop not found');
    }

    const settings = LoyaltyService.getSettings(shop.id);
    if (!settings || !settings.active) {
      return res.status(200).send('OK');
    }

    // Find or create customer
    let customer = null;
    if (order.customer) {
      customer = CustomerService.getCustomerByShopifyId(shop.id, order.customer.id);
      
      if (!customer) {
        CustomerService.createCustomer(
          shop.id,
          order.customer.id,
          order.customer.email,
          order.customer.first_name,
          order.customer.last_name
        );
        customer = CustomerService.getCustomerByShopifyId(shop.id, order.customer.id);
        
        // Award signup bonus
        if (customer) {
          LoyaltyService.awardSignupBonus(customer.id, shop.id);
        }
      }
    }

    if (customer) {
      // Award points for purchase
      const orderTotal = parseFloat(order.total_price);
      LoyaltyService.awardPointsForPurchase(customer.id, shop.id, orderTotal, order.id);
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Order webhook error:', error);
    res.status(500).send('Error');
  }
});

// Customers/create webhook
router.post('/customers/create', async (req, res) => {
  const customerData = req.body;
  const shopDomain = req.headers['x-shopify-shop-domain'];
  
  try {
    const LoyaltyService = require('../services/loyaltyService');
    const CustomerService = require('../services/customerService');
    
    const shop = ShopService.getShopByDomain(shopDomain);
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
    res.status(500).send('Error');
  }
});

// App/uninstall webhook
router.post('/app/uninstall', async (req, res) => {
  const { shop_domain } = req.body;
  
  try {
    ShopService.deleteShop(shop_domain);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Uninstall webhook error:', error);
    res.status(500).send('Error');
  }
});

module.exports = router;
