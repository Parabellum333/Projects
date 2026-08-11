const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const ReturnRequest = require('../models/ReturnRequest');
const ReturnRule = require('../models/ReturnRule');
const ShopifyService = require('../services/ShopifyService');
const PDFGenerator = require('../services/PDFGenerator');
const EmailService = require('../services/EmailService');

// Customer portal - view orders and request returns
router.get('/', async (req, res) => {
  try {
    const { shop, customer_id } = req.query;
    
    if (!shop || !customer_id) {
      return res.redirect('/');
    }

    const shopRecord = Shop.findByDomain(shop);
    
    if (!shopRecord) {
      return res.status(404).send('Shop not found');
    }

    const session = await shopify.session.fromSession({
      id: shopRecord.id.toString(),
      shop: shop,
      accessToken: shopRecord.access_token,
      isOnline: false,
    });

    const shopifyService = new ShopifyService(session);
    
    // Get customer orders
    const orders = await shopifyService.getOrdersByCustomer(customer_id);
    
    // Get customer's existing return requests
    const existingReturns = ReturnRequest.findByCustomerId(customer_id.toString());

    res.render('customer/portal', {
      shopDomain: shop,
      customerId: customer_id,
      orders,
      existingReturns,
    });
  } catch (error) {
    console.error('Customer portal error:', error);
    res.status(500).send('Error loading customer portal');
  }
});

// Request return form
router.get('/request/:orderId', async (req, res) => {
  try {
    const { shop, customer_id } = req.query;
    const { orderId } = req.params;

    const shopRecord = Shop.findByDomain(shop);
    
    if (!shopRecord) {
      return res.status(404).send('Shop not found');
    }

    const session = await shopify.session.fromSession({
      id: shopRecord.id.toString(),
      shop: shop,
      accessToken: shopRecord.access_token,
      isOnline: false,
    });

    const shopifyService = new ShopifyService(session);
    const order = await shopifyService.getOrder(orderId);

    res.render('customer/request-return', {
      shopDomain: shop,
      customerId: customer_id,
      order,
    });
  } catch (error) {
    console.error('Error loading return form:', error);
    res.status(500).send('Error loading return form');
  }
});

// Submit return request
router.post('/submit', async (req, res) => {
  try {
    const { 
      shop, 
      customer_id, 
      customer_email, 
      customer_name, 
      order_id, 
      items, 
      reason,
      refund_type 
    } = req.body;

    const shopRecord = Shop.findByDomain(shop);
    
    if (!shopRecord) {
      return res.status(404).send('Shop not found');
    }

    // Parse items from JSON
    const itemsArray = JSON.parse(items);
    
    // Calculate refund amount
    let refundAmount = itemsArray.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);

    // Check for free return rules
    const session = await shopify.session.fromSession({
      id: shopRecord.id.toString(),
      shop: shop,
      accessToken: shopRecord.access_token,
      isOnline: false,
    });

    const shopifyService = new ShopifyService(session);
    const order = await shopifyService.getOrder(order_id);
    
    // Evaluate rules
    const matchedRule = ReturnRule.evaluateRules(shopRecord.id, order.total_price);
    let isFreeReturn = false;
    let shippingCost = 10.00; // Default shipping cost
    
    if (matchedRule && matchedRule.action === 'free_return') {
      isFreeReturn = true;
      shippingCost = 0;
    }

    // Create return request
    const result = ReturnRequest.create({
      shopId: shopRecord.id,
      orderId: order_id,
      customerId: customer_id.toString(),
      customerEmail: customer_email,
      customerName: customer_name,
      items: itemsArray,
      reason,
      refundAmount,
      refundType: refund_type || 'partial',
      shippingCost,
      isFreeReturn,
    });

    // Get the created return request
    const returnRequest = ReturnRequest.findById(result.lastInsertRowid);

    res.render('customer/confirmation', {
      returnRequest,
      shopDomain: shop,
    });
  } catch (error) {
    console.error('Error submitting return request:', error);
    res.status(500).send('Error submitting return request');
  }
});

// View return status
router.get('/returns/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const returnRequest = ReturnRequest.findByRequestId(requestId);
    
    if (!returnRequest) {
      return res.status(404).send('Return request not found');
    }

    res.render('customer/return-status', {
      returnRequest,
    });
  } catch (error) {
    console.error('Error loading return status:', error);
    res.status(500).send('Error loading return status');
  }
});

// Download return label
router.get('/label/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const returnRequest = ReturnRequest.findByRequestId(requestId);
    
    if (!returnRequest || !returnRequest.label_path) {
      return res.status(404).send('Label not available');
    }

    const filePath = returnRequest.label_path.replace('/labels/', '');
    res.download(`public/labels/${filePath}`);
  } catch (error) {
    console.error('Error downloading label:', error);
    res.status(500).send('Error downloading label');
  }
});

module.exports = router;
