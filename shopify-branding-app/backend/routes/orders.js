const express = require('express');
const router = express.Router();
const { getDb } = require('../models/database');
const { generateInvoicePDF, generateLabelPDF, generateThankYouCardPDF } = require('../utils/pdfGenerator');
const { sendToSupplierEmail, sendToSupplierAPI } = require('../utils/emailService');

/**
 * Middleware to check authentication
 */
function requireAuth(req, res, next) {
  if (!req.session.shopifyAccessToken) {
    return res.redirect('/auth?shop=' + (req.session.shop || ''));
  }
  next();
}

router.use(requireAuth);

/**
 * GET /admin/orders - List all orders
 */
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    
    const stmt = db.prepare('SELECT * FROM orders WHERE shop_id = ? ORDER BY created_at DESC');
    const orders = stmt.all(shopId);
    
    res.render('pages/orders', {
      title: 'Orders',
      orders: orders || [],
      success: null,
      error: null
    });
  } catch (error) {
    console.error('Orders list error:', error);
    res.render('pages/orders', {
      title: 'Orders',
      orders: [],
      success: null,
      error: error.message
    });
  }
});

/**
 * GET /admin/orders/:id - Order details
 */
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    const orderId = req.params.id;
    
    const stmt = db.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ?');
    const order = stmt.get(orderId, shopId);
    
    if (!order) {
      return res.status(404).render('pages/error', {
        title: 'Not Found',
        message: 'Order not found'
      });
    }
    
    res.render('pages/order-detail', {
      title: 'Order #' + order.order_number,
      order: order,
      branding: null,
      error: null
    });
  } catch (error) {
    console.error('Order detail error:', error);
    res.status(500).render('pages/error', {
      title: 'Error',
      message: error.message
    });
  }
});

/**
 * POST /admin/orders/:id/generate - Generate PDF documents for order
 */
router.post('/:id/generate', async (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    const orderId = req.params.id;
    
    // Get order
    const orderStmt = db.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ?');
    const order = orderStmt.get(orderId, shopId);
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Get branding settings
    const brandingStmt = db.prepare('SELECT * FROM branding_settings WHERE shop_id = ?');
    const branding = brandingStmt.get(shopId);
    
    // Parse items
    const items = JSON.parse(order.items || '[]');
    
    // Generate PDFs
    const invoicePath = await generateInvoicePDF(order, items, branding);
    const labelPath = await generateLabelPDF(order, branding);
    const cardPath = await generateThankYouCardPDF(order, branding);
    
    // Update order with PDF paths
    const updateStmt = db.prepare(`
      UPDATE orders 
      SET invoice_pdf = ?, label_pdf = ?, card_pdf = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    updateStmt.run(invoicePath, labelPath, cardPath, 'generated', orderId);
    
    res.json({
      success: true,
      message: 'PDF documents generated successfully',
      paths: {
        invoice: invoicePath,
        label: labelPath,
        card: cardPath
      }
    });
  } catch (error) {
    console.error('Generate PDF error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /admin/orders/:id/preview - Preview PDF
 */
router.get('/:id/preview', (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    const orderId = req.params.id;
    const { type } = req.query; // invoice, label, or card
    
    const orderStmt = db.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ?');
    const order = orderStmt.get(orderId, shopId);
    
    if (!order) {
      return res.status(404).send('Order not found');
    }
    
    let pdfPath;
    switch (type) {
      case 'label':
        pdfPath = order.label_pdf;
        break;
      case 'card':
        pdfPath = order.card_pdf;
        break;
      default:
        pdfPath = order.invoice_pdf;
    }
    
    if (!pdfPath) {
      return res.status(404).send('PDF not generated yet');
    }
    
    res.render('pages/preview', {
      title: 'Preview - ' + type,
      order: order,
      pdfType: type,
      pdfPath: pdfPath
    });
  } catch (error) {
    console.error('Preview error:', error);
    res.status(500).send('Error loading preview');
  }
});

/**
 * POST /admin/orders/:id/send-to-supplier - Send to supplier
 */
router.post('/:id/send-to-supplier', async (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    const orderId = req.params.id;
    const { method } = req.body; // email or api
    
    // Get order
    const orderStmt = db.prepare('SELECT * FROM orders WHERE id = ? AND shop_id = ?');
    const order = orderStmt.get(orderId, shopId);
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (!order.invoice_pdf || !order.label_pdf || !order.card_pdf) {
      return res.status(400).json({ error: 'PDFs not generated yet' });
    }
    
    let success = false;
    let responseText = '';
    
    if (method === 'api') {
      const result = await sendToSupplierAPI(order);
      success = result.success;
      responseText = result.response;
    } else {
      const result = await sendToSupplierEmail(order);
      success = result.success;
      responseText = result.response;
    }
    
    // Update order
    const updateStmt = db.prepare(`
      UPDATE orders 
      SET sent_to_supplier = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    updateStmt.run(success ? 1 : 0, success ? 'sent' : 'failed', orderId);
    
    // Log the attempt
    const logStmt = db.prepare(`
      INSERT INTO supplier_logs (order_id, method, recipient, status, response)
      VALUES (?, ?, ?, ?, ?)
    `);
    logStmt.run(
      orderId, 
      method, 
      method === 'email' ? process.env.SUPPLIER_EMAIL : process.env.SUPPLIER_API_URL,
      success ? 'success' : 'failed',
      responseText
    );
    
    res.json({
      success: success,
      message: success ? 'Sent to supplier successfully' : 'Failed to send to supplier',
      response: responseText
    });
  } catch (error) {
    console.error('Send to supplier error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /admin/orders/sync - Sync orders from Shopify
 */
router.post('/sync', async (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    const accessToken = req.session.shopifyAccessToken;
    
    // Fetch orders from Shopify API
    const response = await fetch(`https://${shopId}/admin/api/2023-10/orders.json?limit=50`, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch orders from Shopify');
    }
    
    const data = await response.json();
    const shopifyOrders = data.orders || [];
    
    let syncedCount = 0;
    
    for (const so of shopifyOrders) {
      // Check if order already exists
      const existingStmt = db.prepare('SELECT id FROM orders WHERE shopify_order_id = ?');
      const existing = existingStmt.get(so.admin_graphql_api_id);
      
      if (!existing) {
        // Insert new order
        const insertStmt = db.prepare(`
          INSERT INTO orders (
            shopify_order_id, shop_id, order_number, customer_name, 
            customer_email, shipping_address, total_price, currency, items
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        const shippingAddress = so.shipping_address ? 
          `${so.shipping_address.address1}, ${so.shipping_address.city}, ${so.shipping_address.province} ${so.shipping_address.zip}, ${so.shipping_address.country}` : '';
        
        insertStmt.run(
          so.admin_graphql_api_id,
          shopId,
          so.order_number,
          `${so.customer?.first_name || ''} ${so.customer?.last_name || ''}`.trim(),
          so.customer?.email || '',
          shippingAddress,
          parseFloat(so.total_price) || 0,
          so.currency || 'USD',
          JSON.stringify(so.line_items || [])
        );
        
        syncedCount++;
      }
    }
    
    res.json({
      success: true,
      message: `Synced ${syncedCount} new orders`,
      count: syncedCount
    });
  } catch (error) {
    console.error('Sync orders error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
