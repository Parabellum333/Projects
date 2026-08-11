const axios = require('axios');
const querystring = require('querystring');
const config = require('../config');
const db = require('../models/database');

class AmazonService {
  constructor() {
    this.region = config.amazon.region || 'eu';
    this.baseURLs = {
      eu: 'https://sellingpartnerapi-eu.amazon.com',
      na: 'https://sellingpartnerapi-na.amazon.com',
      fe: 'https://sellingpartnerapi-fe.amazon.com',
    };
    this.clientId = config.amazon.clientId;
    this.clientSecret = config.amazon.clientSecret;
  }

  async getAccessToken(code) {
    try {
      const response = await axios.post(
        'https://login.amazon.com/oauth2/token',
        querystring.stringify({
          grant_type: 'authorization_code',
          code: code,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: `${config.app.url}/auth/amazon/callback`,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;

      // Store tokens in database
      const stmt = db.prepare(`
        INSERT INTO platform_connections (platform, access_token, refresh_token, expires_at, seller_id)
        VALUES ('amazon', ?, ?, ?, ?)
        ON CONFLICT(platform) DO UPDATE SET
          access_token = ?,
          refresh_token = ?,
          expires_at = ?,
          updated_at = CURRENT_TIMESTAMP
      `);

      const expiresAt = Date.now() + (expires_in * 1000);
      stmt.run(access_token, refresh_token, expiresAt, '', access_token, refresh_token, expiresAt);

      return { access_token, refresh_token, expires_in };
    } catch (error) {
      console.error('Amazon OAuth error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAccessTokenFromDB() {
    const stmt = db.prepare('SELECT * FROM platform_connections WHERE platform = ?', 'amazon');
    const connection = stmt.get();

    if (!connection || !connection.access_token) {
      throw new Error('Amazon not connected');
    }

    // Check if token is expired
    if (connection.expires_at && Date.now() > connection.expires_at) {
      await this.refreshAccessToken(connection.refresh_token);
      return this.getAccessTokenFromDB();
    }

    return connection.access_token;
  }

  async refreshAccessToken(refreshToken) {
    try {
      const response = await axios.post(
        'https://login.amazon.com/oauth2/token',
        querystring.stringify({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
          client_id: this.clientId,
          client_secret: this.clientSecret,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;
      const expiresAt = Date.now() + (expires_in * 1000);

      const stmt = db.prepare(`
        UPDATE platform_connections
        SET access_token = ?, refresh_token = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE platform = 'amazon'
      `);

      stmt.run(access_token, refresh_token, expiresAt);

      return { access_token, refresh_token, expires_in };
    } catch (error) {
      console.error('Amazon token refresh error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getOrders(params = {}) {
    const accessToken = await this.getAccessTokenFromDB();
    const baseURL = this.baseURLs[this.region];

    try {
      // First, get the order list
      const ordersResponse = await axios.get(`${baseURL}/orders/v0/orders`, {
        params: {
          CreatedAfter: params.startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          MaxResultsPerPage: params.maxResults || 100,
        },
        headers: {
          'x-amz-access-token': accessToken,
        },
      });

      const orders = ordersResponse.data.payload?.Orders || [];

      // Get order items for each order
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          try {
            const itemsResponse = await axios.get(
              `${baseURL}/orders/v0/orders/${order.AmazonOrderId}/orderItems`,
              {
                headers: {
                  'x-amz-access-token': accessToken,
                },
              }
            );
            order.OrderItems = itemsResponse.data.payload?.OrderItems || [];
          } catch (error) {
            console.error(`Error fetching items for order ${order.AmazonOrderId}:`, error.message);
            order.OrderItems = [];
          }
          return order;
        })
      );

      return { orders: ordersWithItems, NextToken: ordersResponse.data.payload?.NextToken };
    } catch (error) {
      console.error('Amazon get orders error:', error.response?.data || error.message);
      throw error;
    }
  }

  async updateOrderStatus(orderId, trackingData) {
    const accessToken = await this.getAccessTokenFromDB();
    const baseURL = this.baseURLs[this.region];

    try {
      const response = await axios.post(
        `${baseURL}/orders/v0/orders/${orderId}/shipmentConfirmation`,
        {
          packages: [
            {
              packageReferenceId: orderId,
              carrierCode: trackingData.carrierCode,
              trackingNumber: trackingData.trackingNumber,
              shipDate: new Date().toISOString(),
            },
          ],
        },
        {
          headers: {
            'x-amz-access-token': accessToken,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Amazon update order status error:', error.response?.data || error.message);
      throw error;
    }
  }

  parseOrder(amazonOrder) {
    const buyerInfo = amazonOrder.BuyerInfo || {};
    const shippingAddress = amazonOrder.ShippingAddress || {};

    return {
      platformOrderId: amazonOrder.AmazonOrderId,
      platform: 'amazon',
      customerName: `${buyerInfo.BuyerName || shippingAddress.Name || 'Unknown'}`,
      customerEmail: buyerInfo.BuyerEmail || '',
      totalAmount: parseFloat(amazonOrder.OrderTotal?.Amount || 0),
      currency: amazonOrder.OrderTotal?.CurrencyCode || 'USD',
      status: amazonOrder.OrderStatus?.toLowerCase(),
      fulfillmentStatus: amazonOrder.FulfillmentChannel === 'AFN' ? 'fulfilled' : 'unfulfilled',
      itemsJson: JSON.stringify(amazonOrder.OrderItems || []),
      shippingAddressJson: JSON.stringify(shippingAddress),
      createdAtPlatform: amazonOrder.PurchaseDate,
      items: (amazonOrder.OrderItems || []).map(item => ({
        sku: item.SellerSKU || '',
        product_name: item.Title || 'Unknown Product',
        quantity: item.QuantityOrdered || 1,
        price: parseFloat(item.ItemPrice?.Amount || 0),
        platform_product_id: item.ASIN || '',
      })),
    };
  }
}

module.exports = new AmazonService();
