const express = require('express');
const router = express.Router();
const OrderService = require('../services/OrderService');

module.exports = function(db, authMiddleware) {
  // Orders dashboard
  router.get('/', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      
      // Get orders from Shopify
      const ordersResult = await orderService.getOrders({ limit: 50 });
      const orders = ordersResult.success ? ordersResult.data : [];

      // Get order statistics
      const stats = {
        total: orders.length,
        unfulfilled: orders.filter(o => o.fulfillment_status === 'unfulfilled').length,
        fulfilled: orders.filter(o => o.fulfillment_status === 'fulfilled').length,
        totalRevenue: orders.reduce((sum, o) => sum + parseFloat(o.total_price || 0), 0)
      };

      res.render('dashboard/orders', {
        shop,
        orders,
        stats
      });
    } catch (error) {
      console.error('Error loading orders:', error);
      res.render('dashboard/orders', {
        shop: req.shop,
        orders: [],
        stats: { total: 0, unfulfilled: 0, fulfilled: 0, totalRevenue: 0 },
        error: error.message
      });
    }
  });

  // Get single order details
  router.get('/:id', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      
      const orderResult = await orderService.getOrder(req.params.id);
      
      if (!orderResult.success) {
        return res.status(404).json({ error: orderResult.error });
      }

      // Check if this is a dropshipping order
      const dropshippingProducts = [];
      for (const lineItem of orderResult.data.line_items) {
        const product = db.db.prepare(`
          SELECT * FROM products 
          WHERE shop_id = ? AND shopify_product_id = ?
        `).get(shop.id, lineItem.product_id);

        if (product && product.source_url) {
          dropshippingProducts.push({
            ...lineItem,
            sourceUrl: product.source_url,
            supplierName: product.vendor
          });
        }
      }

      res.json({
        success: true,
        order: orderResult.data,
        dropshippingProducts
      });
    } catch (error) {
      console.error('Error getting order:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Fulfill order (send to supplier)
  router.post('/:id/fulfill', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const { tracking_number, tracking_url, tracking_company, notify_customer } = req.body;
      
      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      const orderResult = await orderService.getOrder(req.params.id);
      
      if (!orderResult.success) {
        return res.status(404).json({ error: orderResult.error });
      }

      const trackingInfo = {
        tracking_number,
        tracking_url: tracking_url || '',
        tracking_company: tracking_company || 'Supplier'
      };

      const result = await orderService.fulfillOrder(
        req.params.id,
        orderResult.data.line_items,
        trackingInfo
      );

      if (result.success) {
        db.logImportHistory(
          shop.id,
          null,
          'order_fulfilled',
          'success',
          `Order #${orderResult.data.order_number} fulfilled with tracking: ${tracking_number}`
        );

        res.json({ success: true, message: 'Order fulfilled successfully' });
      } else {
        res.status(400).json({ error: result.error });
      }
    } catch (error) {
      console.error('Error fulfilling order:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Add tracking to existing order
  router.post('/:id/tracking', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const { tracking_number, tracking_url, tracking_company } = req.body;
      
      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      
      const result = await orderService.addTracking(
        req.params.id,
        tracking_number,
        tracking_url || '',
        tracking_company || 'Supplier Shipping'
      );

      if (result.success) {
        db.logImportHistory(
          shop.id,
          null,
          'tracking_added',
          'success',
          `Tracking added to order: ${tracking_number}`
        );

        res.json({ success: true, message: 'Tracking added successfully' });
      } else {
        res.status(400).json({ error: result.error });
      }
    } catch (error) {
      console.error('Error adding tracking:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Send order to supplier
  router.post('/:id/send-to-supplier', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const { supplier_notes } = req.body;
      
      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      const orderResult = await orderService.getOrder(req.params.id);
      
      if (!orderResult.success) {
        return res.status(404).json({ error: orderResult.error });
      }

      // Add supplier notes to order
      const note = supplier_notes 
        ? `SUPPLIER INSTRUCTIONS: ${supplier_notes}`
        : 'Dropshipping order - Please fulfill and provide tracking';

      await orderService.updateOrderNote(req.params.id, note);

      db.logImportHistory(
        shop.id,
        null,
        'sent_to_supplier',
        'success',
        `Order #${orderResult.data.order_number} sent to supplier`
      );

      res.json({ success: true, message: 'Order sent to supplier' });
    } catch (error) {
      console.error('Error sending order to supplier:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Bulk fulfill orders
  router.post('/bulk-fulfill', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const { order_ids, tracking_info } = req.body;
      
      if (!order_ids || !Array.isArray(order_ids)) {
        return res.status(400).json({ error: 'Invalid order IDs' });
      }

      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      const results = [];

      for (const orderId of order_ids) {
        try {
          const orderResult = await orderService.getOrder(orderId);
          if (orderResult.success) {
            const fulfillResult = await orderService.fulfillOrder(
              orderId,
              orderResult.data.line_items,
              tracking_info || {}
            );
            results.push({ orderId, success: fulfillResult.success });
          }
        } catch (error) {
          results.push({ orderId, success: false, error: error.message });
        }
      }

      res.json({ success: true, results });
    } catch (error) {
      console.error('Error bulk fulfilling:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
