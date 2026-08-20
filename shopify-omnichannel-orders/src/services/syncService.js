const Order = require('../models/Order');
const tiktokService = require('./tiktokService');
const amazonService = require('./amazonService');
const ebayService = require('./eBayService');
const etsyService = require('./etsyService');
const shopifyService = require('./shopifyService');

class SyncService {
  constructor() {
    this.services = {
      tiktok: tiktokService,
      amazon: amazonService,
      ebay: ebayService,
      etsy: etsyService,
    };
  }

  async syncAllPlatforms() {
    const results = {
      tiktok: { success: false, orders: 0, error: null },
      amazon: { success: false, orders: 0, error: null },
      ebay: { success: false, orders: 0, error: null },
      etsy: { success: false, orders: 0, error: null },
    };

    for (const [platform, service] of Object.entries(this.services)) {
      try {
        const platformResult = await this.syncPlatform(platform);
        results[platform] = platformResult;
      } catch (error) {
        results[platform].error = error.message;
        console.error(`Error syncing ${platform}:`, error.message);
      }
    }

    return results;
  }

  async syncPlatform(platform) {
    const service = this.services[platform];
    
    if (!service) {
      throw new Error(`Unknown platform: ${platform}`);
    }

    // Get orders from platform
    const platformOrders = await service.getOrders();
    let syncedCount = 0;

    for (const order of platformOrders.orders || []) {
      try {
        // Parse order to unified format
        const parsedOrder = service.parseOrder(order);
        
        // Create or update in database
        await Order.create(parsedOrder);
        syncedCount++;
      } catch (error) {
        console.error(`Error syncing order ${order.id || order.orderId}:`, error.message);
      }
    }

    return {
      success: true,
      orders: syncedCount,
      error: null,
    };
  }

  async syncSingleOrder(platform, orderId) {
    const service = this.services[platform];
    
    if (!service) {
      throw new Error(`Unknown platform: ${platform}`);
    }

    // This would need a getOrderByID method in each service
    // For now, we'll do a full sync and filter
    const result = await this.syncPlatform(platform);
    return result;
  }

  async updateTrackingInAllPlatforms(orderId, trackingData) {
    const results = {
      tiktok: { success: false, error: null },
      amazon: { success: false, error: null },
      ebay: { success: false, error: null },
      etsy: { success: false, error: null },
      shopify: { success: false, error: null },
    };

    // Update in database first
    await Order.updateStatus(orderId, {
      trackingNumber: trackingData.trackingNumber,
      trackingCompany: trackingData.trackingCompany,
      trackingUrl: trackingData.trackingUrl,
      fulfillmentStatus: 'fulfilled',
    });

    // Get the order to know which platforms it exists on
    const order = Order.getWithItems(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Update in each platform
    for (const [platform, service] of Object.entries(this.services)) {
      try {
        if (platform === 'tiktok') {
          await service.updateOrderStatus(order.platform_order_id, {
            trackingNumber: trackingData.trackingNumber,
            shippingProviderId: trackingData.shippingProviderId,
          });
        } else if (platform === 'amazon') {
          await service.updateOrderStatus(order.platform_order_id, {
            trackingNumber: trackingData.trackingNumber,
            carrierCode: trackingData.carrierCode,
          });
        } else if (platform === 'ebay') {
          await service.updateOrderStatus(order.platform_order_id, {
            trackingNumber: trackingData.trackingNumber,
            carrierCode: trackingData.carrierCode,
            quantity: 1,
          });
        } else if (platform === 'etsy') {
          await service.updateOrderStatus(order.platform_order_id, {
            trackingNumber: trackingData.trackingNumber,
            carrierName: trackingData.carrierName,
          });
        }
        results[platform].success = true;
      } catch (error) {
        results[platform].error = error.message;
        console.error(`Error updating ${platform}:`, error.message);
      }
    }

    // Update in Shopify if linked
    if (order.shopify_order_id) {
      try {
        await shopifyService.updateOrderFulfillment(order.shopify_order_id, trackingData);
        results.shopify.success = true;
      } catch (error) {
        results.shopify.error = error.message;
        console.error('Error updating Shopify:', error.message);
      }
    }

    return results;
  }

  async generateMonthlyReport(year, month) {
    const reportMonth = `${year}-${String(month).padStart(2, '0')}`;
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    const platforms = ['tiktok', 'amazon', 'ebay', 'etsy'];
    const reports = [];

    for (const platform of platforms) {
      try {
        const revenueData = await Order.getRevenueByPlatform(startDate, endDate);
        const platformData = revenueData.find(r => r.platform === platform);

        const report = {
          report_month: reportMonth,
          platform: platform,
          total_orders: platformData?.order_count || 0,
          total_revenue: platformData?.total_revenue || 0,
          fulfilled_orders: 0,
          pending_orders: 0,
          cancelled_orders: 0,
        };

        // Get status counts
        const allOrders = Order.getAll({
          platform,
          startDate,
          endDate,
        });

        report.fulfilled_orders = allOrders.filter(o => o.fulfillment_status === 'fulfilled').length;
        report.pending_orders = allOrders.filter(o => o.status === 'pending').length;
        report.cancelled_orders = allOrders.filter(o => o.status === 'cancelled').length;

        reports.push(report);

        // Cache in database
        const stmt = db.prepare(`
          INSERT INTO monthly_reports (report_month, platform, total_orders, total_revenue, fulfilled_orders, pending_orders, cancelled_orders)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(report_month, platform) DO UPDATE SET
            total_orders = ?,
            total_revenue = ?,
            fulfilled_orders = ?,
            pending_orders = ?,
            cancelled_orders = ?,
            generated_at = CURRENT_TIMESTAMP
        `);

        stmt.run(
          reportMonth, platform,
          report.total_orders, report.total_revenue,
          report.fulfilled_orders, report.pending_orders, report.cancelled_orders,
          report.total_orders, report.total_revenue,
          report.fulfilled_orders, report.pending_orders, report.cancelled_orders
        );
      } catch (error) {
        console.error(`Error generating report for ${platform}:`, error.message);
      }
    }

    return reports;
  }
}

const db = require('../models/database');
module.exports = new SyncService();
