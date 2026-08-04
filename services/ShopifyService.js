const crypto = require('crypto');
const axios = require('axios');
const querystring = require('querystring');
const Shop = require('../models/Shop');
const EmailTemplate = require('../models/EmailTemplate');
const SMSTemplate = require('../models/SMSTemplate');

class ShopifyService {
  constructor() {
    this.apiKey = process.env.SHOPIFY_API_KEY;
    this.apiSecret = process.env.SHOPIFY_API_SECRET;
    this.scopes = process.env.SHOPIFY_SCOPES || 'read_orders,write_orders,read_customers,write_customers';
  }

  generateAuthURL(shopDomain) {
    const nonce = crypto.randomBytes(16).toString('hex');
    const params = {
      client_id: this.apiKey,
      scope: this.scopes,
      redirect_uri: `${process.env.APP_URL}/auth/shopify/callback`,
      state: nonce,
      'grant_options[]': 'per-user'
    };

    return `https://${shopDomain}/admin/oauth/authorize?${querystring.stringify(params)}`;
  }

  async getAccessToken(code, shopDomain) {
    const url = `https://${shopDomain}/admin/oauth/access_token`;
    
    const response = await axios.post(url, {
      client_id: this.apiKey,
      client_secret: this.apiSecret,
      code
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    return response.data.access_token;
  }

  async verifyHMAC(headers, body) {
    const hmacHeader = headers['x-shopify-hmac-sha256'];
    if (!hmacHeader) return false;

    const digest = crypto
      .createHmac('sha256', this.apiSecret)
      .update(body, 'utf8')
      .digest('base64');

    return crypto.timingSafeEqual(Buffer.from(hmacHeader), Buffer.from(digest));
  }

  async createWebhook(shopDomain, accessToken, topic, address) {
    const url = `https://${shopDomain}/admin/api/2023-10/webhooks.json`;
    
    try {
      const response = await axios.post(
        url,
        {
          webhook: {
            topic,
            address,
            format: 'json'
          }
        },
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      return response.data.webhook;
    } catch (error) {
      console.error('Error creating webhook:', error.response?.data || error.message);
      throw error;
    }
  }

  async setupWebhooks(shopDomain, accessToken) {
    const ngrokUrl = process.env.NGROK_URL || process.env.APP_URL;
    
    const webhooks = [
      { topic: 'carts/update', address: `${ngrokUrl}/webhooks/cart/update` },
      { topic: 'checkouts/create', address: `${ngrokUrl}/webhooks/checkout/create` },
      { topic: 'orders/create', address: `${ngrokUrl}/webhooks/order/create` }
    ];

    const results = [];
    for (const webhook of webhooks) {
      try {
        const result = await this.createWebhook(
          shopDomain,
          accessToken,
          webhook.topic,
          webhook.address
        );
        results.push({ success: true, webhook: result });
      } catch (error) {
        results.push({ success: false, error: error.message });
      }
    }

    return results;
  }

  async handleCartUpdate(shopId, cartData) {
    const Cart = require('../models/Cart');
    
    // Check if cart already exists
    let cart = await Cart.findByCartId(cartData.id);

    if (cart) {
      // Update existing cart
      await Cart.update(cartData.id, {
        customer_email: cartData.customer?.email || cart.customer_email,
        customer_name: cartData.customer?.name || cart.customer_name,
        customer_phone: cartData.customer?.phone || cart.customer_phone,
        items: JSON.stringify(cartData.line_items || []),
        total_price: parseFloat(cartData.total_price) || cart.total_price,
        currency: cartData.currency || cart.currency,
        recovery_url: cartData.recovery_url || cart.recovery_url,
        updated_at: new Date().toISOString()
      });
    } else {
      // Create new cart
      await Cart.create({
        shop_id: shopId,
        cart_id: cartData.id,
        customer_email: cartData.customer?.email,
        customer_name: cartData.customer?.name || cartData.customer?.first_name + ' ' + cartData.customer?.last_name,
        customer_phone: cartData.customer?.phone,
        items: cartData.line_items || [],
        total_price: parseFloat(cartData.total_price) || 0,
        currency: cartData.currency,
        recovery_url: cartData.recovery_url
      });
    }
  }

  async markCartAsRecovered(cartId) {
    const Cart = require('../models/Cart');
    await Cart.markAsRecovered(cartId);
  }

  async initializeShop(shopDomain, accessToken) {
    const result = await Shop.createOrUpdate(shopDomain, accessToken);
    const shopId = result.id;

    // Initialize default templates
    await EmailTemplate.initializeDefaultTemplates(shopId);
    await SMSTemplate.initializeDefaultTemplates(shopId);

    // Setup webhooks
    await this.setupWebhooks(shopDomain, accessToken);

    return shopId;
  }
}

module.exports = new ShopifyService();
