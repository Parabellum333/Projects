const axios = require('axios');
const puppeteer = require('puppeteer');

class ShopifyService {
  constructor(shopDomain, accessToken) {
    this.shopDomain = shopDomain;
    this.accessToken = accessToken;
    this.baseUrl = `https://${shopDomain}/admin/api/2023-10`;
    this.headers = {
      'X-Shopify-Access-Token': accessToken,
      'Content-Type': 'application/json'
    };
  }

  // Create or update product in Shopify
  async createProduct(productData) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/products.json`,
        { product: productData },
        { headers: this.headers }
      );
      return { success: true, data: response.data.product };
    } catch (error) {
      console.error('Error creating Shopify product:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  async updateProduct(productId, productData) {
    try {
      const response = await axios.put(
        `${this.baseUrl}/products/${productId}.json`,
        { product: productData },
        { headers: this.headers }
      );
      return { success: true, data: response.data.product };
    } catch (error) {
      console.error('Error updating Shopify product:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  async deleteProduct(productId) {
    try {
      await axios.delete(`${this.baseUrl}/products/${productId}.json`, {
        headers: this.headers
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting Shopify product:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  async getProduct(productId) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/products/${productId}.json`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.product };
    } catch (error) {
      console.error('Error getting Shopify product:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  async getAllProducts(limit = 50) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/products.json?limit=${limit}`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.products };
    } catch (error) {
      console.error('Error getting Shopify products:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Update inventory
  async updateInventory(locationId, inventoryItemId, quantity) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/inventory_levels/set.json`,
        {
          location_id: locationId,
          inventory_item_id: inventoryItemId,
          available: quantity
        },
        { headers: this.headers }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error updating inventory:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Get locations for inventory management
  async getLocations() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/locations.json`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.locations };
    } catch (error) {
      console.error('Error getting locations:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Create webhook for inventory updates
  async createWebhook(topic, address) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/webhooks.json`,
        {
          webhook: {
            topic: topic,
            address: address,
            format: 'json'
          }
        },
        { headers: this.headers }
      );
      return { success: true, data: response.data.webhook };
    } catch (error) {
      console.error('Error creating webhook:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  async getWebhooks() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/webhooks.json`,
        { headers: this.headers }
      );
      return { success: true, data: response.data.webhooks };
    } catch (error) {
      console.error('Error getting webhooks:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }
}

module.exports = ShopifyService;
