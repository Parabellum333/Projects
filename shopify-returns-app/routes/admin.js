const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const ReturnRequest = require('../models/ReturnRequest');
const ReturnRule = require('../models/ReturnRule');
const ShopifyService = require('../services/ShopifyService');
const PDFGenerator = require('../services/PDFGenerator');
const EmailService = require('../services/EmailService');

// Admin Dashboard
router.get('/', async (req, res) => {
  try {
    const shopDomain = req.query.shop;
    
    if (!shopDomain) {
      return res.redirect('/auth?shop=your-store.myshopify.com');
    }

    const shop = Shop.findByDomain(shopDomain);
    
    if (!shop) {
      return res.redirect(`/auth?shop=${shopDomain}`);
    }

    const session = await shopify.session.fromSession({
      id: shop.id.toString(),
      shop: shopDomain,
      accessToken: shop.access_token,
      isOnline: false,
    });

    const shopifyService = new ShopifyService(session);
    const shopInfo = await shopifyService.getShop();
    
    const returns = ReturnRequest.findByShopId(shop.id);
    const statistics = ReturnRequest.getStatistics(shop.id);
    const rules = ReturnRule.findByShopId(shop.id);

    res.render('admin/dashboard', {
      shop: shopInfo,
      shopDomain,
      returns,
      statistics: statistics.overview,
      productStats: statistics.byProduct,
      rules,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).send('Error loading dashboard');
  }
});

// View single return request
router.get('/returns/:id', async (req, res) => {
  try {
    const returnRequest = ReturnRequest.findById(req.params.id);
    
    if (!returnRequest) {
      return res.status(404).send('Return request not found');
    }

    res.render('admin/return-detail', { returnRequest });
  } catch (error) {
    console.error('Error loading return detail:', error);
    res.status(500).send('Error loading return detail');
  }
});

// Approve return and generate label
router.post('/returns/:id/approve', async (req, res) => {
  try {
    const returnRequest = ReturnRequest.findById(req.params.id);
    
    if (!returnRequest) {
      return res.status(404).json({ error: 'Return request not found' });
    }

    // Generate tracking number
    const trackingNumber = `RTN${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    
    // Get shop info
    const shop = Shop.findById(returnRequest.shop_id);
    const session = await shopify.session.fromSession({
      id: shop.id.toString(),
      shop: shop.shop_domain,
      accessToken: shop.access_token,
      isOnline: false,
    });
    
    const shopifyService = new ShopifyService(session);
    const shopInfo = await shopifyService.getShop();

    // Generate PDF label
    const labelData = await PDFGenerator.generateReturnLabel(returnRequest, shopInfo.name);
    
    // Update return request
    ReturnRequest.updateWithTracking(returnRequest.id, trackingNumber, labelData.url);
    ReturnRequest.updateStatus(returnRequest.id, 'approved');

    // Send notifications
    await EmailService.sendSupplierNotification(returnRequest, shopInfo.name);
    await EmailService.sendCustomerConfirmation(returnRequest, shopInfo.name, labelData.url);

    res.json({ success: true, labelUrl: labelData.url, trackingNumber });
  } catch (error) {
    console.error('Error approving return:', error);
    res.status(500).json({ error: 'Error approving return' });
  }
});

// Reject return
router.post('/returns/:id/reject', async (req, res) => {
  try {
    const { reason } = req.body;
    
    ReturnRequest.updateStatus(req.params.id, 'rejected');
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error rejecting return:', error);
    res.status(500).json({ error: 'Error rejecting return' });
  }
});

// Process refund
router.post('/returns/:id/refund', async (req, res) => {
  try {
    const returnRequest = ReturnRequest.findById(req.params.id);
    const shop = Shop.findById(returnRequest.shop_id);
    
    const session = await shopify.session.fromSession({
      id: shop.id.toString(),
      shop: shop.shop_domain,
      accessToken: shop.access_token,
      isOnline: false,
    });

    const shopifyService = new ShopifyService(session);
    
    // Create refund in Shopify
    const refundData = {
      shipping: {
        full_refund: true,
      },
      refund_line_items: returnRequest.items.map(item => ({
        line_item_id: item.lineItemId,
        quantity: item.quantity,
        restock_type: 'no_restock',
      })),
      notify: true,
      note: `Refund for return request ${returnRequest.request_id}. Reason: ${returnRequest.reason}`,
    };

    const refund = await shopifyService.createRefund(returnRequest.order_id, refundData);
    
    // Update return status
    ReturnRequest.updateStatus(returnRequest.id, 'completed');

    res.json({ success: true, refund });
  } catch (error) {
    console.error('Error processing refund:', error);
    res.status(500).json({ error: 'Error processing refund' });
  }
});

// Create return rule
router.post('/rules', async (req, res) => {
  try {
    const { shop, name, conditionType, conditionValue, action } = req.body;
    
    const shopRecord = Shop.findByDomain(shop);
    
    ReturnRule.create(shopRecord.id, {
      name,
      conditionType,
      conditionValue: parseFloat(conditionValue),
      action,
    });

    res.redirect(`/admin?shop=${shop}`);
  } catch (error) {
    console.error('Error creating rule:', error);
    res.status(500).send('Error creating rule');
  }
});

// Toggle rule active/inactive
router.post('/rules/:id/toggle', async (req, res) => {
  try {
    ReturnRule.toggleActive(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error toggling rule:', error);
    res.status(500).json({ error: 'Error toggling rule' });
  }
});

// Delete rule
router.delete('/rules/:id', async (req, res) => {
  try {
    ReturnRule.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting rule:', error);
    res.status(500).json({ error: 'Error deleting rule' });
  }
});

module.exports = router;
