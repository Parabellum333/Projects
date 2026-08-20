const axios = require('axios');
const crypto = require('crypto');
const config = require('../config');
const db = require('../models/database');

class ShopifyService {
  constructor() {
    this.apiKey = config.shopify.apiKey;
    this.apiSecret = config.shopify.apiSecret;
    this.scopes = config.shopify.scopes;
    this.shopUrl = config.shopify.shopUrl;
  }

  getAuthUrl() {
    const state = Math.random().toString(36).substring(2);
    const redirectUri = `${config.app.url}/auth/shopify/callback`;
    
    return `https://${this.shopUrl}/admin/oauth/authorize?client_id=${this.apiKey}&scope=${encodeURIComponent(this.scopes.join(','))}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}`;
  }

  async getAccessToken(code, shop) {
    try {
      const response = await axios.post(
        `https://${shop}/admin/oauth/access_token`,
        {
          client_id: this.apiKey,
          client_secret: this.apiSecret,
          code: code,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      const { access_token } = response.data;

      // Store tokens in database
      const stmt = db.prepare(`
        INSERT INTO platform_connections (platform, access_token, seller_id)
        VALUES ('shopify', ?, ?)
        ON CONFLICT(platform) DO UPDATE SET
          access_token = ?,
          seller_id = ?,
          updated_at = CURRENT_TIMESTAMP
      `);

      stmt.run(access_token, shop, access_token, shop);

      return { access_token, shop };
    } catch (error) {
      console.error('Shopify OAuth error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAccessTokenFromDB() {
    const stmt = db.prepare('SELECT * FROM platform_connections WHERE platform = ?', 'shopify');
    const connection = stmt.get();

    if (!connection || !connection.access_token) {
      throw new Error('Shopify not connected');
    }

    return {
      accessToken: connection.access_token,
      shop: connection.seller_id,
    };
  }

  async createOrder(orderData) {
    const { accessToken, shop } = await this.getAccessTokenFromDB();

    try {
      const response = await axios.post(
        `https://${shop}/admin/api/2024-01/orders.json`,
        {
          order: {
            line_items: orderData.lineItems,
            customer: orderData.customer,
            shipping_address: orderData.shippingAddress,
            billing_address: orderData.billingAddress,
            financial_status: orderData.financialStatus || 'pending',
            fulfillment_status: orderData.fulfillmentStatus || 'unfulfilled',
            note: orderData.note,
            tags: orderData.tags || '',
          },
        },
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.order;
    } catch (error) {
      console.error('Shopify create order error:', error.response?.data || error.message);
      throw error;
    }
  }

  async updateOrderFulfillment(orderId, trackingData) {
    const { accessToken, shop } = await this.getAccessTokenFromDB();

    try {
      // First, get the order to find line item IDs
      const orderResponse = await axios.get(
        `https://${shop}/admin/api/2024-01/orders/${orderId}.json`,
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
          },
        }
      );

      const order = orderResponse.data.order;
      const lineItemIds = order.line_items.map(item => item.id);

      // Create fulfillment
      const response = await axios.post(
        `https://${shop}/admin/api/2024-01/orders/${orderId}/fulfillments.json`,
        {
          fulfillment: {
            line_items_by_id: lineItemIds.reduce((acc, id) => {
              acc[id] = 1;
              return acc;
            }, {}),
            tracking_info: {
              number: trackingData.trackingNumber,
              url: trackingData.trackingUrl,
              company: trackingData.trackingCompany,
            },
            notify_customer: true,
          },
        },
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.fulfillment;
    } catch (error) {
      console.error('Shopify update fulfillment error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getOrder(orderId) {
    const { accessToken, shop } = await this.getAccessTokenFromDB();

    try {
      const response = await axios.get(
        `https://${shop}/admin/api/2024-01/orders/${orderId}.json`,
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
          },
        }
      );

      return response.data.order;
    } catch (error) {
      console.error('Shopify get order error:', error.response?.data || error.message);
      throw error;
    }
  }

  parseOrder(shopifyOrder) {
    return {
      platformOrderId: shopifyOrder.order_number.toString(),
      platform: 'shopify',
      shopify_order_id: shopifyOrder.id.toString(),
      customerName: `${shopifyOrder.customer?.first_name || ''} ${shopifyOrder.customer?.last_name || ''}`.trim(),
      customerEmail: shopifyOrder.customer?.email || '',
      totalAmount: parseFloat(shopifyOrder.total_price || 0),
      currency: shopifyOrder.currency || 'USD',
      status: shopifyOrder.financial_status,
      fulfillmentStatus: shopifyOrder.fulfillment_status,
      itemsJson: JSON.stringify(shopifyOrder.line_items || []),
      shippingAddressJson: JSON.stringify(shopifyOrder.shipping_address || {}),
      createdAtPlatform: shopifyOrder.created_at,
      items: (shopifyOrder.line_items || []).map(item => ({
        sku: item.sku || '',
        product_name: item.title,
        quantity: item.quantity,
        price: parseFloat(item.price || 0),
        platform_product_id: item.product_id?.toString() || '',
      })),
    };
  }
}

module.exports = new ShopifyService();
