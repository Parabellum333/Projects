const { shopifyApi } = require('@shopify/shopify-api');
const config = require('../config/config');

// Initialize Shopify API
const shopify = shopifyApi({
  apiKey: config.shopify.apiKey,
  apiSecret: config.shopify.apiSecret,
  scopes: config.shopify.scopes,
  hostName: config.shopify.host.replace(/^https?:\/\//, ''),
  apiVersion: '2023-10',
  isEmbeddedApp: false,
});

class ShopifyService {
  getSession(shop) {
    return shopify.session.getOfflineId(shop);
  }

  async getAdminApiClient(session) {
    return await shopify.clients.rest({ session });
  }

  // Fetch all products from Shopify
  async fetchAllProducts(session) {
    const client = await this.getAdminApiClient(session);
    const products = [];
    let pageUrl = null;

    do {
      const response = await client.get({
        path: 'products',
        query: { limit: 250, ...(pageUrl && { page_info: pageUrl }) },
      });
      
      products.push(...response.body.products);
      pageUrl = response.headers?.get('link')?.includes('rel="next"') 
        ? this.extractNextPageUrl(response.headers.get('link'))
        : null;
    } while (pageUrl);

    return products;
  }

  extractNextPageUrl(linkHeader) {
    if (!linkHeader) return null;
    const match = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
    return match ? match[1] : null;
  }

  // Create or update ScriptTag for search widget
  async manageScriptTag(session, scriptUrl) {
    const client = await this.getAdminApiClient(session);
    
    try {
      // Check if script tag already exists
      const existing = await client.get({
        path: 'script_tags',
        query: { src: scriptUrl },
      });

      if (existing.body.script_tags && existing.body.script_tags.length > 0) {
        // Update existing
        const scriptTag = existing.body.script_tags[0];
        return await client.put({
          path: `script_tags/${scriptTag.id}`,
          data: {
            script_tag: {
              event: 'onload',
              src: scriptUrl,
            },
          },
        });
      } else {
        // Create new
        return await client.post({
          path: 'script_tags',
          data: {
            script_tag: {
              event: 'onload',
              src: scriptUrl,
            },
          },
        });
      }
    } catch (error) {
      console.error('Error managing script tag:', error);
      throw error;
    }
  }

  // Remove script tag
  async removeScriptTag(session, scriptUrl) {
    const client = await this.getAdminApiClient(session);
    
    try {
      const existing = await client.get({
        path: 'script_tags',
        query: { src: scriptUrl },
      });

      if (existing.body.script_tags && existing.body.script_tags.length > 0) {
        const scriptTag = existing.body.script_tags[0];
        return await client.delete({
          path: `script_tags/${scriptTag.id}`,
        });
      }
    } catch (error) {
      console.error('Error removing script tag:', error);
      throw error;
    }
  }

  // Get shop domain from session
  getShopDomain(session) {
    return session.shop;
  }
}

module.exports = new ShopifyService();
