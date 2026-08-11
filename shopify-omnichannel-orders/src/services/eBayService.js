const axios = require('axios');
const querystring = require('querystring');
const config = require('../config');
const db = require('../models/database');

class eBayService {
  constructor() {
    this.environment = config.ebay.environment || 'sandbox';
    this.baseURLs = {
      sandbox: 'https://api.sandbox.ebay.com',
      production: 'https://api.ebay.com',
    };
    this.authURLs = {
      sandbox: 'https://auth.sandbox.ebay.com/oauth2',
      production: 'https://auth.ebay.com/oauth2',
    };
    this.clientId = config.ebay.clientId;
    this.clientSecret = config.ebay.clientSecret;
  }

  async getAccessToken(code) {
    try {
      const authHeader = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post(
        `${this.authURLs[this.environment]}/token`,
        querystring.stringify({
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: `${config.app.url}/auth/ebay/callback`,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${authHeader}`,
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;

      // Store tokens in database
      const stmt = db.prepare(`
        INSERT INTO platform_connections (platform, access_token, refresh_token, expires_at, seller_id)
        VALUES ('ebay', ?, ?, ?, ?)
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
      console.error('eBay OAuth error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAccessTokenFromDB() {
    const stmt = db.prepare('SELECT * FROM platform_connections WHERE platform = ?', 'ebay');
    const connection = stmt.get();

    if (!connection || !connection.access_token) {
      throw new Error('eBay not connected');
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
      const authHeader = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post(
        `${this.authURLs[this.environment]}/token`,
        querystring.stringify({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
          redirect_uri: `${config.app.url}/auth/ebay/callback`,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${authHeader}`,
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;
      const expiresAt = Date.now() + (expires_in * 1000);

      const stmt = db.prepare(`
        UPDATE platform_connections
        SET access_token = ?, refresh_token = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE platform = 'ebay'
      `);

      stmt.run(access_token, refresh_token, expiresAt);

      return { access_token, refresh_token, expires_in };
    } catch (error) {
      console.error('eBay token refresh error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getOrders(params = {}) {
    const accessToken = await this.getAccessTokenFromDB();
    const baseURL = this.baseURLs[this.environment];

    try {
      const response = await axios.get(`${baseURL}/sell/fulfillment/v1/order`, {
        params: {
          orderCreateDate: `[${params.startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()}..${new Date().toISOString()}]`,
          limit: params.limit || 100,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
        },
      });

      return {
        orders: response.data.orders || [],
        total: response.data.total,
      };
    } catch (error) {
      console.error('eBay get orders error:', error.response?.data || error.message);
      throw error;
    }
  }

  async updateOrderStatus(orderId, trackingData) {
    const accessToken = await this.getAccessTokenFromDB();
    const baseURL = this.baseURLs[this.environment];

    try {
      const response = await axios.post(
        `${baseURL}/sell/fulfillment/v1/shipping_fulfillment`,
        {
          carrierCode: trackingData.carrierCode,
          shippedLineItems: [
            {
              lineItemId: orderId,
              quantity: trackingData.quantity || 1,
            },
          ],
          shipmentTrackingDetails: {
            trackingNumber: trackingData.trackingNumber,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('eBay update order status error:', error.response?.data || error.message);
      throw error;
    }
  }

  parseOrder(ebayOrder) {
    const buyer = ebayOrder.buyerUsername || 'Unknown';
    const shippingAddress = ebayOrder.shippingAddress || {};
    const lineItems = ebayOrder.lineItems || [];

    return {
      platformOrderId: ebayOrder.orderId,
      platform: 'ebay',
      customerName: buyer,
      customerEmail: '',
      totalAmount: parseFloat(ebayOrder.total?.value || 0),
      currency: ebayOrder.total?.currency || 'USD',
      status: ebayOrder.orderStatus?.toLowerCase(),
      fulfillmentStatus: ebayOrder.fulfillmentStatus === 'FULFILLED' ? 'fulfilled' : 'unfulfilled',
      itemsJson: JSON.stringify(lineItems),
      shippingAddressJson: JSON.stringify(shippingAddress),
      createdAtPlatform: ebayOrder.createDate,
      items: lineItems.map(item => ({
        sku: item.sku || '',
        product_name: item.title || 'Unknown Product',
        quantity: item.quantity || 1,
        price: parseFloat(item.transaction?.total?.value || 0),
        platform_product_id: item.itemId || '',
      })),
    };
  }

  getAuthUrl() {
    const state = Math.random().toString(36).substring(2);
    return `${this.authURLs[this.environment]}/authorize?client_id=${this.clientId}&redirect_uri=${encodeURIComponent(`${config.app.url}/auth/ebay/callback`)}&response_type=code&state=${state}`;
  }
}

module.exports = new eBayService();
