const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');
const { restResources } = require('@shopify/shopify-api/rest/admin/2024-01');
const config = require('../config/config');

// Initialize Shopify API
shopifyApi.initialize({
  apiKey: config.shopify.apiKey,
  apiSecret: config.shopify.apiSecret,
  scopes: config.shopify.scopes,
  hostName: config.shopify.hostName.replace(/^https?:\/\//, ''),
  apiVersion: config.shopify.apiVersion,
  isEmbeddedApp: false,
  restResources
});

class ShopifyService {
  constructor(accessToken, domain) {
    this.accessToken = accessToken;
    this.domain = domain;
    this.session = {
      accessToken,
      scope: config.shopify.scopes.join(','),
      shop: domain
    };
  }

  async getThemes() {
    try {
      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/themes.json`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch themes');
      const data = await response.json();
      return data.themes || [];
    } catch (error) {
      console.error('Error fetching themes:', error.message);
      throw error;
    }
  }

  async applyTheme(themeId) {
    try {
      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/themes/${themeId}.json`, {
        method: 'PUT',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          theme: { role: 'main' }
        })
      });
      
      if (!response.ok) throw new Error('Failed to apply theme');
      const data = await response.json();
      return data.theme;
    } catch (error) {
      console.error('Error applying theme:', error.message);
      throw error;
    }
  }

  async createProduct(productData) {
    try {
      const shopifyProduct = {
        title: productData.title,
        body_html: productData.description || '',
        vendor: productData.vendor || 'AI Generated',
        product_type: productData.productType || '',
        tags: productData.tags || '',
        variants: [{
          price: productData.price || '0.00',
          compare_at_price: productData.comparePrice || null,
          sku: productData.sku || '',
          inventory_management: 'shopify',
          inventory_quantity: productData.inventoryQuantity || 0
        }]
      };

      // Add image if available
      if (productData.imageUrl) {
        shopifyProduct.images = [{ src: productData.imageUrl }];
      }

      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/products.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ product: shopifyProduct })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData.errors));
      }
      
      const data = await response.json();
      return data.product;
    } catch (error) {
      console.error('Error creating product:', error.message);
      throw error;
    }
  }

  async bulkCreateProducts(products) {
    const results = [];
    const errors = [];

    for (let i = 0; i < products.length; i++) {
      try {
        const shopifyProduct = await this.createProduct(products[i]);
        results.push({
          localProduct: products[i],
          shopifyProduct,
          success: true
        });
        
        // Rate limiting - Shopify allows ~2 requests per second
        if ((i + 1) % 2 === 0) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        errors.push({
          product: products[i],
          error: error.message
        });
      }
    }

    return { results, errors };
  }

  async updateProduct(shopifyProductId, productData) {
    try {
      const shopifyProduct = {
        title: productData.title,
        body_html: productData.description || '',
        vendor: productData.vendor || '',
        product_type: productData.productType || '',
        tags: productData.tags || ''
      };

      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/products/${shopifyProductId}.json`, {
        method: 'PUT',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ product: shopifyProduct })
      });
      
      if (!response.ok) throw new Error('Failed to update product');
      const data = await response.json();
      return data.product;
    } catch (error) {
      console.error('Error updating product:', error.message);
      throw error;
    }
  }

  async deleteProduct(shopifyProductId) {
    try {
      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/products/${shopifyProductId}.json`, {
        method: 'DELETE',
        headers: {
          'X-Shopify-Access-Token': this.accessToken
        }
      });
      
      return response.ok;
    } catch (error) {
      console.error('Error deleting product:', error.message);
      throw error;
    }
  }

  async createCollection(collectionData) {
    try {
      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/collections.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          collection: {
            title: collectionData.title,
            body_html: collectionData.description || '',
            published: true
          }
        })
      });
      
      if (!response.ok) throw new Error('Failed to create collection');
      const data = await response.json();
      return data.collection;
    } catch (error) {
      console.error('Error creating collection:', error.message);
      throw error;
    }
  }

  async addProductsToCollection(collectionId, productIds) {
    try {
      const collects = productIds.map(productId => ({
        collection_id: collectionId,
        product_id: productId
      }));

      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/collects.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ collect: collects[0] }) // Add one at a time
      });
      
      if (!response.ok) throw new Error('Failed to add products to collection');
      const data = await response.json();
      return data.collect;
    } catch (error) {
      console.error('Error adding products to collection:', error.message);
      throw error;
    }
  }

  async createPage(title, body, templateSuffix = null) {
    try {
      const pageData = {
        title,
        body_html: body,
        published: true
      };

      if (templateSuffix) {
        pageData.template_suffix = templateSuffix;
      }

      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/pages.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ page: pageData })
      });
      
      if (!response.ok) throw new Error('Failed to create page');
      const data = await response.json();
      return data.page;
    } catch (error) {
      console.error('Error creating page:', error.message);
      throw error;
    }
  }

  async createPolicyPages(policies) {
    const pages = [];
    
    if (policies.shippingPolicy) {
      const shippingPage = await this.createPage('Shipping Policy', policies.shippingPolicy, 'shipping');
      pages.push(shippingPage);
    }
    
    if (policies.refundPolicy) {
      const refundPage = await this.createPage('Refund Policy', policies.refundPolicy, 'refund');
      pages.push(refundPage);
    }
    
    if (policies.privacyPolicy) {
      const privacyPage = await this.createPage('Privacy Policy', policies.privacyPolicy, 'privacy');
      pages.push(privacyPage);
    }
    
    if (policies.termsOfService) {
      const termsPage = await this.createPage('Terms of Service', policies.termsOfService, 'terms');
      pages.push(termsPage);
    }
    
    return pages;
  }

  async updateShopSettings(settings) {
    try {
      // Update shop name and other settings via GraphQL
      const query = `
        mutation {
          shopUpdate(input: {
            ${settings.name ? `name: "${settings.name}"` : ''}
            ${settings.email ? `customerEmail: "${settings.email}"` : ''}
          }) {
            shop {
              name
              email
            }
          }
        }
      `;

      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/graphql.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating shop settings:', error.message);
      // This is non-critical, so we don't throw
      return null;
    }
  }

  async getStoreInfo() {
    try {
      const response = await fetch(`https://${this.domain}/admin/api/${config.shopify.apiVersion}/shop.json`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch shop info');
      const data = await response.json();
      return data.shop;
    } catch (error) {
      console.error('Error fetching shop info:', error.message);
      throw error;
    }
  }
}

module.exports = ShopifyService;
