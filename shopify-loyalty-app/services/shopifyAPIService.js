require('dotenv').config();
const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');
const crypto = require('crypto');

// Initialize Shopify API
const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET,
  scopes: process.env.SHOPIFY_SCOPES.split(','),
  hostName: process.env.SHOPIFY_HOST_NAME,
  apiVersion: LATEST_API_VERSION,
  isEmbeddedApp: false,
});

class ShopifyAPIService {
  static async getOnlineAccessToken(shop, code) {
    try {
      const callbackResponse = await shopify.auth.callback({
        rawRequest: { query: { shop, code } }
      });
      return callbackResponse.session;
    } catch (error) {
      console.error('Error getting access token:', error);
      throw error;
    }
  }

  static getAuthUrl(shop, redirectPath = '/auth/callback') {
    return shopify.auth.begin({
      shop: shopify.utils.sanitizeShop(shop),
      callbackPath: redirectPath,
      isOnline: true,
    });
  }

  static verifyRequest(query) {
    const { hmac, shop, timestamp, code } = query;
    
    if (!hmac || !shop) {
      return false;
    }

    const secretKey = process.env.SHOPIFY_API_SECRET;
    const generatedHmac = crypto
      .createHmac('sha256', secretKey)
      .update(Object.keys(query).sort().map(key => `${key}=${query[key]}`).join('&'))
      .digest('base64');

    return generatedHmac === hmac;
  }

  static async getCustomerByEmail(session, email) {
    try {
      const response = await session.get('/admin/api/customers/search.json', {
        query: `email:${email}`
      });
      return response.body.customers[0] || null;
    } catch (error) {
      console.error('Error fetching customer:', error);
      return null;
    }
  }

  static async getCustomerById(session, customerId) {
    try {
      const response = await session.get(`/admin/api/customers/${customerId}.json`);
      return response.body.customer;
    } catch (error) {
      console.error('Error fetching customer:', error);
      return null;
    }
  }

  static async getAllCustomers(session, limit = 50) {
    try {
      const response = await session.get(`/admin/api/customers.json?limit=${limit}`);
      return response.body.customers;
    } catch (error) {
      console.error('Error fetching customers:', error);
      return [];
    }
  }

  static async createDiscountCode(session, discountData) {
    try {
      const response = await session.post('/admin/api/discount_codes.json', {
        data: {
          discount_code: discountData
        }
      });
      return response.body.discount_code;
    } catch (error) {
      console.error('Error creating discount code:', error);
      return null;
    }
  }

  static async createOrderNote(session, orderId, note) {
    try {
      const response = await session.put(`/admin/api/orders/${orderId}.json`, {
        data: {
          order: { note: note }
        }
      });
      return response.body.order;
    } catch (error) {
      console.error('Error updating order:', error);
      return null;
    }
  }

  static async installScriptTag(session, scriptSrc) {
    try {
      // First check if script tag already exists
      const existingTags = await session.get('/admin/api/script_tags.json');
      const existingTag = existingTags.body.script_tags.find(
        tag => tag.src === scriptSrc
      );

      if (existingTag) {
        return existingTag;
      }

      // Create new script tag
      const response = await session.post('/admin/api/script_tags.json', {
        data: {
          script_tag: {
            event: 'onload',
            src: scriptSrc
          }
        }
      });
      return response.body.script_tag;
    } catch (error) {
      console.error('Error installing script tag:', error);
      return null;
    }
  }

  static async uninstallScriptTag(session, scriptSrc) {
    try {
      const existingTags = await session.get('/admin/api/script_tags.json');
      const tagToRemove = existingTags.body.script_tags.find(
        tag => tag.src === scriptSrc
      );

      if (tagToRemove) {
        await session.delete(`/admin/api/script_tags/${tagToRemove.id}.json`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error uninstalling script tag:', error);
      return false;
    }
  }

  static async sendWebhook(session, topic, address) {
    try {
      const response = await session.post('/admin/api/webhooks.json', {
        data: {
          webhook: {
            topic: topic,
            address: address,
            format: 'json'
          }
        }
      });
      return response.body.webhook;
    } catch (error) {
      console.error('Error creating webhook:', error);
      return null;
    }
  }

  static async deleteWebhook(session, webhookId) {
    try {
      await session.delete(`/admin/api/webhooks/${webhookId}.json`);
      return true;
    } catch (error) {
      console.error('Error deleting webhook:', error);
      return false;
    }
  }

  static async getOrdersByCustomer(session, customerId, limit = 10) {
    try {
      const response = await session.get(
        `/admin/api/orders.json?customer_id=${customerId}&limit=${limit}`
      );
      return response.body.orders;
    } catch (error) {
      console.error('Error fetching orders:', error);
      return [];
    }
  }

  static async getProductById(session, productId) {
    try {
      const response = await session.get(`/admin/api/products/${productId}.json`);
      return response.body.product;
    } catch (error) {
      console.error('Error fetching product:', error);
      return null;
    }
  }
}

module.exports = ShopifyAPIService;
