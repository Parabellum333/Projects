const axios = require('axios');
const crypto = require('crypto');
const config = require('../config');
const db = require('../models/database');

class EtsyService {
  constructor() {
    this.baseURL = 'https://openapi.etsy.com/v3';
    this.keystring = config.etsy.keystring;
    this.sharedSecret = config.etsy.sharedSecret;
  }

  async getAccessToken(code) {
    try {
      const response = await axios.post(
        `${this.baseURL}/application/oauth/token`,
        {
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: `${config.app.url}/auth/etsy/callback`,
          client_id: this.keystring,
          client_secret: this.sharedSecret,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.keystring,
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;

      // Store tokens in database
      const stmt = db.prepare(`
        INSERT INTO platform_connections (platform, access_token, refresh_token, expires_at, seller_id)
        VALUES ('etsy', ?, ?, ?, ?)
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
      console.error('Etsy OAuth error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAccessTokenFromDB() {
    const stmt = db.prepare('SELECT * FROM platform_connections WHERE platform = ?', 'etsy');
    const connection = stmt.get();

    if (!connection || !connection.access_token) {
      throw new Error('Etsy not connected');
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
        `${this.baseURL}/application/oauth/token`,
        {
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
          client_id: this.keystring,
          client_secret: this.sharedSecret,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.keystring,
          },
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;
      const expiresAt = Date.now() + (expires_in * 1000);

      const stmt = db.prepare(`
        UPDATE platform_connections
        SET access_token = ?, refresh_token = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE platform = 'etsy'
      `);

      stmt.run(access_token, refresh_token, expiresAt);

      return { access_token, refresh_token, expires_in };
    } catch (error) {
      console.error('Etsy token refresh error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getOrders(params = {}) {
    const accessToken = await this.getAccessTokenFromDB();

    try {
      const response = await axios.get(`${this.baseURL}/shops/me/orders`, {
        params: {
          limit: params.limit || 25,
          offset: params.offset || 0,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-api-key': this.keystring,
        },
      });

      return {
        orders: response.data.results || [],
        count: response.data.count,
      };
    } catch (error) {
      console.error('Etsy get orders error:', error.response?.data || error.message);
      throw error;
    }
  }

  async updateOrderStatus(orderId, trackingData) {
    const accessToken = await this.getAccessTokenFromDB();

    try {
      const response = await axios.post(
        `${this.baseURL}/shops/me/receipts/${orderId}/shipping-profiles`,
        {
          carrier_name: trackingData.carrierName,
          tracking_number: trackingData.trackingNumber,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'x-api-key': this.keystring,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Etsy update order status error:', error.response?.data || error.message);
      throw error;
    }
  }

  parseOrder(etsyOrder) {
    const buyer =etsyOrder.buyer_user_id ? `User ${etsyOrder.buyer_user_id}` : 'Unknown';
    const shippingAddress = etsyOrder.receipt_shipping_address || {};
    const listings = etsyOrder.listings || [];

    return {
      platformOrderId: etsyOrder.order_id.toString(),
      platform: 'etsy',
      customerName: buyer,
      customerEmail: '',
      totalAmount: parseFloat(etsyOrder.total_price?.divisor ? etsyOrder.total_price.dividend / etsyOrder.total_price.divisor : 0),
      currency: etsyOrder.currency_code || 'USD',
      status: etsyOrder.state?.toLowerCase(),
      fulfillmentStatus: etsyOrder.is_paid ? 'fulfilled' : 'unfulfilled',
      itemsJson: JSON.stringify(listings),
      shippingAddressJson: JSON.stringify(shippingAddress),
      createdAtPlatform: new Date(etsyOrder.create_date * 1000).toISOString(),
      items: listings.map(item => ({
        sku: item.sku || '',
        product_name: item.title || 'Unknown Product',
        quantity: item.quantity || 1,
        price: parseFloat(item.price?.divisor ? item.price.dividend / item.price.divisor : 0),
        platform_product_id: item.listing_id?.toString() || '',
      })),
    };
  }

  getAuthUrl() {
    const state = Math.random().toString(36).substring(2);
    return `https://www.etsy.com/oauth/connect?client_id=${this.keystring}&redirect_uri=${encodeURIComponent(`${config.app.url}/auth/etsy/callback`)}&response_type=code&state=${state}&scope=orders_r%20orders_w`;
  }
}

module.exports = new EtsyService();
