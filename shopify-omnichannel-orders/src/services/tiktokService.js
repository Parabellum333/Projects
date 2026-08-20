const axios = require('axios');
const crypto = require('crypto');
const config = require('../config');
const db = require('../models/database');

class TikTokShopService {
  constructor() {
    this.baseURL = 'https://open-api.tiktokglobalshop.com';
    this.appKey = config.tiktok.appKey;
    this.appSecret = config.tiktok.appSecret;
  }

  async getAccessToken(code) {
    try {
      const response = await axios.post(`${this.baseURL}/oauth2/token`, {
        app_key: this.appKey,
        app_secret: this.appSecret,
        grant_type: 'authorized_code',
        auth_code: code,
      });

      const { access_token, refresh_token, expires_in } = response.data.data;

      // Store tokens in database
      const stmt = db.prepare(`
        INSERT INTO platform_connections (platform, access_token, refresh_token, expires_at, seller_id)
        VALUES ('tiktok', ?, ?, ?, ?)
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
      console.error('TikTok OAuth error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getAccessTokenFromDB() {
    const stmt = db.prepare('SELECT * FROM platform_connections WHERE platform = ?', 'tiktok');
    const connection = stmt.get();

    if (!connection || !connection.access_token) {
      throw new Error('TikTok not connected');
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
      const response = await axios.post(`${this.baseURL}/oauth2/refresh_token`, {
        app_key: this.appKey,
        app_secret: this.appSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      });

      const { access_token, refresh_token, expires_in } = response.data.data;
      const expiresAt = Date.now() + (expires_in * 1000);

      const stmt = db.prepare(`
        UPDATE platform_connections
        SET access_token = ?, refresh_token = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE platform = 'tiktok'
      `);

      stmt.run(access_token, refresh_token, expiresAt);

      return { access_token, refresh_token, expires_in };
    } catch (error) {
      console.error('TikTok token refresh error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getOrders(params = {}) {
    const accessToken = await this.getAccessTokenFromDB();
    const timestamp = Math.floor(Date.now() / 1000);

    // Generate signature
    const stringToSign = `${this.appKey}${timestamp}${accessToken}`;
    const signature = crypto
      .createHmac('sha256', this.appSecret)
      .update(stringToSign)
      .digest('hex')
      .toUpperCase();

    try {
      const response = await axios.post(
        `${this.baseURL}/order/202309/orders/search`,
        {
          page_size: params.pageSize || 20,
          page_token: params.pageToken || '',
          order_status: params.orderStatus || 'UNSHIPPED',
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Access-Token': accessToken,
            'X-Tts-Access-Timestamp': timestamp,
            'X-Tts-Access-Sign': signature,
          },
        }
      );

      return response.data.data || { orders: [], page_token: '' };
    } catch (error) {
      console.error('TikTok get orders error:', error.response?.data || error.message);
      throw error;
    }
  }

  async updateOrderStatus(orderId, trackingData) {
    const accessToken = await this.getAccessTokenFromDB();
    const timestamp = Math.floor(Date.now() / 1000);

    const stringToSign = `${this.appKey}${timestamp}${accessToken}`;
    const signature = crypto
      .createHmac('sha256', this.appSecret)
      .update(stringToSign)
      .digest('hex')
      .toUpperCase();

    try {
      const response = await axios.post(
        `${this.baseURL}/order/202309/packages/shipping_info/update`,
        {
          order_id: orderId,
          tracking_number: trackingData.trackingNumber,
          shipping_provider_id: trackingData.shippingProviderId,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Access-Token': accessToken,
            'X-Tts-Access-Timestamp': timestamp,
            'X-Tts-Access-Sign': signature,
          },
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('TikTok update order status error:', error.response?.data || error.message);
      throw error;
    }
  }

  parseOrder(tiktokOrder) {
    return {
      platformOrderId: tiktokOrder.id,
      platform: 'tiktok',
      customerName: `${tiktokOrder.recipient_address.first_name} ${tiktokOrder.recipient_address.last_name}`,
      customerEmail: tiktokOrder.recipient_address.email || '',
      totalAmount: parseFloat(tiktokOrder.payment?.total_amount || 0),
      currency: tiktokOrder.payment?.currency || 'USD',
      status: tiktokOrder.order_status?.toLowerCase(),
      fulfillmentStatus: tiktokOrder.package_list?.[0]?.status === 'SHIPPED' ? 'fulfilled' : 'unfulfilled',
      itemsJson: JSON.stringify(tiktokOrder.line_items || []),
      shippingAddressJson: JSON.stringify(tiktokOrder.recipient_address || {}),
      createdAtPlatform: new Date(tiktokOrder.create_time * 1000).toISOString(),
      items: (tiktokOrder.line_items || []).map(item => ({
        sku: item.sku || '',
        product_name: item.product_name,
        quantity: item.quantity,
        price: parseFloat(item.sale_price || 0),
        platform_product_id: item.product_id,
      })),
    };
  }
}

module.exports = new TikTokShopService();
