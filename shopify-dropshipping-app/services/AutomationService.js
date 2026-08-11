const cron = require('node-cron');
const DatabaseService = require('../models/DatabaseService');
const ShopifyService = require('./ShopifyService');
const OrderService = require('./OrderService');
const AliExpressScraperService = require('./AliExpressScraperService');

class AutomationService {
  constructor(db) {
    this.db = db;
    this.scraper = new AliExpressScraperService();
  }

  // Start all automation jobs
  startAutomationJobs() {
    // Price monitoring - every 6 hours
    cron.schedule('0 */6 * * *', async () => {
      console.log('🔄 Running price monitoring...');
      await this.monitorPrices();
    });

    // Inventory sync - every 6 hours
    cron.schedule('30 */6 * * *', async () => {
      console.log('📦 Running inventory sync...');
      await this.syncInventory();
    });

    // Auto-fulfill orders - every hour
    cron.schedule('0 * * * *', async () => {
      console.log('🚀 Processing pending orders...');
      await this.processPendingOrders();
    });

    // Tracking updates - every 4 hours
    cron.schedule('0 */4 * * *', async () => {
      console.log('📮 Updating tracking information...');
      await this.updateTracking();
    });

    // Daily reports at midnight
    cron.schedule('0 0 * * *', async () => {
      console.log('📊 Generating daily reports...');
      await this.generateDailyReport();
    });

    console.log('✅ All automation jobs scheduled');
  }

  // Monitor supplier prices and alert on changes
  async monitorPrices() {
    const shops = this.db.getAllShops();
    
    for (const shop of shops) {
      const products = this.db.getProductsByShopId(shop.id, { status: 'active' });
      
      for (const product of products) {
        if (!product.source_url) continue;

        try {
          const scrapedData = await this.scraper.scrapeProduct(product.source_url);
          
          if (!scrapedData.success) continue;

          const currentPrice = parseFloat(product.price);
          const newPrice = scrapedData.data.price;

          if (Math.abs(currentPrice - newPrice) > 0.01) {
            // Price changed - log and potentially alert
            this.db.logImportHistory(
              shop.id,
              product.id,
              'price_change',
              'warning',
              `Price changed from $${currentPrice} to $${newPrice}`
            );

            // Auto-update if enabled
            const autoUpdatePrice = this.db.getSetting(shop.id, 'auto_update_price');
            if (autoUpdatePrice === 'true') {
              const markupPercent = parseFloat(this.db.getSetting(shop.id, 'price_markup_percentage') || '30');
              const newRetailPrice = newPrice * (1 + markupPercent / 100);

              this.db.updateProduct(product.id, {
                price: newPrice,
                compare_price: newRetailPrice
              });

              // Update in Shopify
              if (product.shopify_product_id) {
                const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);
                await shopifyService.updateProduct(product.shopify_product_id, {
                  variants: [{
                    price: newRetailPrice
                  }]
                });
              }
            }
          }
        } catch (error) {
          console.error(`Error monitoring price for product ${product.id}:`, error.message);
        }
      }
    }
  }

  // Sync inventory levels with suppliers
  async syncInventory() {
    const shops = this.db.getAllShops();
    
    for (const shop of shops) {
      const products = this.db.getProductsByShopId(shop.id, { status: 'active' });
      
      for (const product of products) {
        if (!product.source_url) continue;

        try {
          const scrapedData = await this.scraper.scrapeProduct(product.source_url);
          
          if (!scrapedData.success) continue;

          const currentInventory = product.inventory_quantity;
          const newInventory = scrapedData.data.inventory;

          if (currentInventory !== newInventory) {
            this.db.updateProduct(product.id, {
              inventory_quantity: newInventory,
              last_synced_at: new Date().toISOString()
            });

            // Update in Shopify if enabled
            const autoUpdateInventory = this.db.getSetting(shop.id, 'auto_update_inventory');
            if (autoUpdateInventory === 'true' && product.shopify_product_id) {
              const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);
              const locations = await shopifyService.getLocations();
              
              if (locations.success && locations.data.length > 0) {
                // Get inventory item ID from Shopify product
                const shopifyProduct = await shopifyService.getProduct(product.shopify_product_id);
                if (shopifyProduct.success) {
                  const variant = shopifyProduct.data.variants[0];
                  await shopifyService.updateInventory(
                    locations.data[0].id,
                    variant.inventory_item_id,
                    newInventory
                  );
                }
              }
            }

            this.db.logImportHistory(
              shop.id,
              product.id,
              'inventory_sync',
              'success',
              `Inventory updated: ${currentInventory} → ${newInventory}`
            );
          }
        } catch (error) {
          console.error(`Error syncing inventory for product ${product.id}:`, error.message);
        }
      }
    }
  }

  // Process pending orders (auto-fulfillment)
  async processPendingOrders() {
    const shops = this.db.getAllShops();
    
    for (const shop of shops) {
      const autoFulfill = this.db.getSetting(shop.id, 'auto_fulfill_orders');
      if (autoFulfill !== 'true') continue;

      try {
        const orderService = new OrderService(shop.shop_domain, shop.access_token);
        const orders = await orderService.getOrders({ status: 'unfulfilled', limit: 50 });

        if (!orders.success) continue;

        for (const order of orders.data) {
          // Check if order contains dropshipping products
          const dropshippingItems = await this.getDropshippingItems(order, shop.id);
          
          if (dropshippingItems.length > 0) {
            // Send order to supplier (in real app, would call supplier API)
            await this.sendOrderToSupplier(order, dropshippingItems, shop);
            
            this.db.logImportHistory(
              shop.id,
              null,
              'order_fulfillment',
              'success',
              `Order #${order.order_number} sent to supplier`
            );
          }
        }
      } catch (error) {
        console.error(`Error processing orders for shop ${shop.shop_domain}:`, error.message);
      }
    }
  }

  // Get dropshipping items from order
  async getDropshippingItems(order, shopId) {
    const dropshippingItems = [];
    
    for (const lineItem of order.line_items) {
      // Check if product exists in our dropshipping database
      const product = this.db.db.prepare(`
        SELECT * FROM products 
        WHERE shop_id = ? AND shopify_product_id = ?
      `).get(shopId, lineItem.product_id);

      if (product && product.source_url) {
        dropshippingItems.push({
          ...lineItem,
          sourceUrl: product.source_url,
          supplierId: product.supplier_id
        });
      }
    }

    return dropshippingItems;
  }

  // Send order to supplier (placeholder for real supplier API integration)
  async sendOrderToSupplier(order, items, shop) {
    // In a real implementation, this would:
    // 1. Call AliExpress/Alibaba API to place order
    // 2. Or send email to supplier
    // 3. Or create order in supplier's system
    
    console.log(`Sending order #${order.order_number} to supplier`);
    console.log(`Items: ${items.map(i => i.title).join(', ')}`);
    console.log(`Shipping to: ${order.shipping_address?.address1}`);

    // Placeholder: Add note to order
    const orderService = new OrderService(shop.shop_domain, shop.access_token);
    await orderService.updateOrderNote(
      order.id,
      `Dropshipping order - Items to be fulfilled by supplier: ${items.map(i => i.sku || i.title).join(', ')}`
    );

    return { success: true };
  }

  // Update tracking information from suppliers
  async updateTracking() {
    const shops = this.db.getAllShops();
    
    for (const shop of shops) {
      // Get orders with pending tracking
      const pendingOrders = this.db.db.prepare(`
        SELECT * FROM order_tracking 
        WHERE shop_id = ? AND tracking_status = 'pending'
      `).all(shop.id);

      for (const pendingOrder of pendingOrders) {
        // In real app, check supplier API for tracking updates
        // For now, just mark as completed
        this.db.db.run(`
          UPDATE order_tracking 
          SET tracking_status = 'completed', updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, pendingOrder.id);

        // Update Shopify order with tracking
        try {
          const orderService = new OrderService(shop.shop_domain, shop.access_token);
          await orderService.addTracking(
            pendingOrder.shopify_order_id,
            pendingOrder.tracking_number,
            pendingOrder.tracking_url,
            'Supplier Shipping'
          );
        } catch (error) {
          console.error(`Error updating tracking for order ${pendingOrder.shopify_order_id}:`, error.message);
        }
      }
    }
  }

  // Generate daily report
  async generateDailyReport() {
    const shops = this.db.getAllShops();
    
    for (const shop of shops) {
      const today = new Date().toISOString().split('T')[0];
      
      // Calculate daily stats
      const stats = this.db.db.prepare(`
        SELECT 
          COUNT(*) as total_orders,
          SUM(total_price) as total_revenue,
          COUNT(CASE WHEN fulfillment_status = 'fulfilled' THEN 1 END) as fulfilled_orders
        FROM orders
        WHERE shop_id = ? AND DATE(created_at) = ?
      `).get(shop.id, today);

      // Log daily report
      this.db.logImportHistory(
        shop.id,
        null,
        'daily_report',
        'info',
        `Daily Report: ${stats.total_orders} orders, $${stats.total_revenue || 0} revenue`
      );
    }
  }

  // Manual order fulfillment
  async fulfillOrder(shopId, orderId, trackingInfo) {
    const shop = this.db.getShopByDomain(shopId);
    if (!shop) {
      return { success: false, error: 'Shop not found' };
    }

    try {
      const orderService = new OrderService(shop.shop_domain, shop.access_token);
      const order = await orderService.getOrder(orderId);

      if (!order.success) {
        return order;
      }

      // Fulfill the order
      const result = await orderService.fulfillOrder(
        orderId,
        order.data.line_items,
        trackingInfo
      );

      if (result.success) {
        this.db.logImportHistory(
          shop.id,
          null,
          'order_fulfilled',
          'success',
          `Order #${order.data.order_number} fulfilled with tracking: ${trackingInfo.tracking_number}`
        );
      }

      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = AutomationService;
