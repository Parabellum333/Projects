const shopify = require('../config/shopify');
const NotificationCache = require('../models/NotificationCache');

class ShopifyService {
  static async getSession(shopDomain, accessToken) {
    const session = new shopify.session.Session({
      id: `${shopDomain}_${accessToken}`,
      shop: shopDomain,
      state: 'state',
      isOnline: false,
      accessToken,
    });
    return session;
  }

  static async getRecentOrders(session, limit = 50) {
    try {
      const client = new shopify.clients.Rest({ session });
      
      const response = await client.get({
        path: 'orders',
        query: {
          limit: limit,
          status: 'any',
          fields: 'id,customer,line_items,created_at,total_price'
        },
      });

      return response.body.orders || [];
    } catch (error) {
      console.error('Error fetching orders:', error);
      return [];
    }
  }

  static async syncOrdersToCache(shopId, session) {
    try {
      const orders = await this.getRecentOrders(session, 100);
      
      for (const order of orders) {
        if (!order.line_items || order.line_items.length === 0) continue;

        const customerName = order.customer 
          ? `${order.customer.first_name || ''} ${order.customer.last_name || ''}`.trim() || 'Cineva'
          : 'Cineva';

        for (const item of order.line_items) {
          await NotificationCache.add(shopId, {
            order_id: `#${order.order_number}-${item.id}`,
            customer_name: customerName,
            product_name: item.title || 'Produs',
            product_image: item.image?.src || null,
            variant_title: item.variant_title || '',
            quantity: item.quantity || 1,
            total_price: order.total_price || '0',
          });
        }
      }

      return orders.length;
    } catch (error) {
      console.error('Error syncing orders:', error);
      return 0;
    }
  }

  static async createScriptTag(session, srcUrl) {
    try {
      const client = new shopify.clients.Rest({ session });

      // Check if script tag already exists
      const existingTags = await client.get({
        path: 'script_tags',
        query: { src: srcUrl }
      });

      if (existingTags.body.script_tags && existingTags.body.script_tags.length > 0) {
        return existingTags.body.script_tags[0];
      }

      // Create new script tag
      const response = await client.post({
        path: 'script_tags',
        data: {
          script_tag: {
            event: 'onload',
            src: srcUrl,
          },
        },
      });

      return response.body.script_tag;
    } catch (error) {
      console.error('Error creating script tag:', error.response?.body || error.message);
      throw error;
    }
  }

  static async deleteScriptTag(session, scriptTagId) {
    try {
      const client = new shopify.clients.Rest({ session });

      await client.delete({
        path: `script_tags/${scriptTagId}`,
      });

      return true;
    } catch (error) {
      console.error('Error deleting script tag:', error);
      return false;
    }
  }

  static async getAllScriptTags(session) {
    try {
      const client = new shopify.clients.Rest({ session });

      const response = await client.get({
        path: 'script_tags',
      });

      return response.body.script_tags || [];
    } catch (error) {
      console.error('Error fetching script tags:', error);
      return [];
    }
  }

  static async getShopInfo(session) {
    try {
      const client = new shopify.clients.Rest({ session });

      const response = await client.get({
        path: 'shop',
      });

      return response.body.shop;
    } catch (error) {
      console.error('Error fetching shop info:', error);
      return null;
    }
  }
}

module.exports = ShopifyService;
