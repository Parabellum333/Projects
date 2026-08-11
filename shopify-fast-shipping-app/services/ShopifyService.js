const { shopifyApi } = require('@shopify/shopify-api');
const { restResources } = require('@shopify/shopify-api/rest/admin/2024-01');

class ShopifyService {
  constructor() {
    this.shopify = shopifyApi({
      apiKey: process.env.SHOPIFY_API_KEY,
      apiSecretKey: process.env.SHOPIFY_API_SECRET,
      scopes: process.env.SHOPIFY_SCOPES.split(','),
      hostName: process.env.SHOPIFY_HOST_NAME,
      apiVersion: '2024-01',
      isEmbeddedApp: true,
      future: {
        v10_100PercentUnifiedRestAndGraphQL: true,
      },
      restResources,
    });
  }

  async getShopSession(shop) {
    // Get session from database or create new one
    const User = require('../models/User');
    return new Promise((resolve, reject) => {
      User.findByShop(shop, (err, user) => {
        if (err) return reject(err);
        if (!user) return resolve(null);
        
        const session = new this.shopify.session.Session({
          id: `admin_${shop}`,
          shop: shop,
          state: '',
          isOnline: false,
          accessToken: user.shopify_access_token,
          scope: process.env.SHOPIFY_SCOPES,
        });
        
        resolve(session);
      });
    });
  }

  async saveSession(session) {
    const User = require('../models/User');
    return new Promise((resolve, reject) => {
      User.findByShop(session.shop, (err, existingUser) => {
        if (err) return reject(err);
        
        if (existingUser) {
          User.updateToken(session.shop, session.accessToken, (err) => {
            if (err) return reject(err);
            resolve(session);
          });
        } else {
          User.create(session.shop, session.accessToken, (err, user) => {
            if (err) return reject(err);
            resolve(session);
          });
        }
      });
    });
  }

  async createProduct(session, productData) {
    const client = new this.shopify.clients.Rest({ session });
    
    try {
      const response = await client.post({
        path: 'products',
        data: {
          product: {
            title: productData.title,
            body_html: productData.description || '',
            vendor: productData.vendor || 'Fast Shipping Supplier',
            product_type: productData.productType || 'Dropship',
            status: 'draft',
            variants: [
              {
                price: productData.price,
                sku: productData.sku || `FS-${Date.now()}`,
                inventory_management: null,
              }
            ],
            images: productData.images ? productData.images.map(img => ({ src: img })) : [],
            tags: 'dropshipping, fast-shipping, ' + (productData.tags || '')
          }
        },
      });
      
      return response.body.product;
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  async updateProduct(session, productId, updates) {
    const client = new this.shopify.clients.Rest({ session });
    
    try {
      const response = await client.put({
        path: `products/${productId}`,
        data: { product: updates }
      });
      
      return response.body.product;
    } catch (error) {
      console.error('Error updating product:', error);
      throw error;
    }
  }

  async getProducts(session, options = {}) {
    const client = new this.shopify.clients.Rest({ session });
    
    try {
      const response = await client.get({
        path: 'products',
        query: options
      });
      
      return response.body.products;
    } catch (error) {
      console.error('Error fetching products:', error);
      throw error;
    }
  }

  async publishProduct(session, productId) {
    return this.updateProduct(session, productId, { status: 'active' });
  }

  buildAuthUrl(shop, redirectUri) {
    return this.shopify.auth.begin({
      shop: shop.replace('.myshopify.com', ''),
      callbackPath: redirectUri,
      isOnline: false,
    });
  }

  async authCallback(query, rawBody) {
    try {
      const callbackResponse = await this.shopify.auth.callback({
        rawRequest: { headers: {}, body: rawBody },
        queryString: query,
      });
      
      return callbackResponse.session;
    } catch (error) {
      console.error('Auth callback error:', error);
      throw error;
    }
  }
}

module.exports = new ShopifyService();
