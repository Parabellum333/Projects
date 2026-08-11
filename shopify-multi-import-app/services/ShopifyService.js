require('dotenv').config();
const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');
const { restResources } = require('@shopify/shopify-api/rest/admin/2024-01');

// Initialize Shopify API
shopifyApi.initialize({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET,
  scopes: process.env.SHOPIFY_SCOPES.split(','),
  hostName: process.env.SHOPIFY_HOST_NAME,
  apiVersion: LATEST_API_VERSION,
  isEmbeddedApp: false,
  restResources,
});

class ShopifyService {
  constructor(accessToken, shopDomain) {
    this.accessToken = accessToken;
    this.shopDomain = shopDomain;
    this.session = {
      accessToken,
      shop: shopDomain,
    };
  }

  async createProduct(productData) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/${LATEST_API_VERSION}/products.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': this.accessToken,
        },
        body: JSON.stringify({
          product: {
            title: productData.title,
            body_html: productData.description || '',
            vendor: productData.vendor,
            product_type: productData.productType,
            tags: productData.tags || '',
            status: productData.status || 'draft',
            images: productData.images?.map(img => ({ src: img })) || [],
            variants: productData.variants?.map(v => ({
              title: v.title,
              option1: v.option1,
              option2: v.option2,
              option3: v.option3,
              sku: v.sku,
              price: v.price.toString(),
              compare_at_price: v.compare_at_price ? v.compare_at_price.toString() : null,
              inventory_management: 'shopify',
              weight: v.weight,
              weight_unit: v.weight_unit,
            })) || [],
            options: productData.options || [
              { name: 'Title', values: ['Default Title'] }
            ],
          },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.errors?.product?.[0] || 'Failed to create product');
      }

      return {
        success: true,
        productId: result.product.id,
        shopifyProductId: result.product.admin_graphql_api_id,
        data: result.product,
      };
    } catch (error) {
      console.error('Shopify API Error:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async updateProduct(shopifyProductId, productData) {
    try {
      // Extract numeric ID if it's a GraphQL ID
      const numericId = shopifyProductId.includes('gid://') 
        ? shopifyProductId.split('/').pop() 
        : shopifyProductId;

      const response = await fetch(`https://${this.shopDomain}/admin/api/${LATEST_API_VERSION}/products/${numericId}.json`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': this.accessToken,
        },
        body: JSON.stringify({
          product: {
            id: numericId,
            title: productData.title,
            body_html: productData.description || '',
            vendor: productData.vendor,
            product_type: productData.productType,
            tags: productData.tags || '',
            status: productData.status || 'draft',
          },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.errors?.product?.[0] || 'Failed to update product');
      }

      return {
        success: true,
        productId: result.product.id,
        data: result.product,
      };
    } catch (error) {
      console.error('Shopify API Error:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async getProducts(limit = 50) {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/${LATEST_API_VERSION}/products.json?limit=${limit}`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.errors?.[0] || 'Failed to fetch products');
      }

      return {
        success: true,
        products: result.products,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async getProductCount() {
    try {
      const response = await fetch(`https://${this.shopDomain}/admin/api/${LATEST_API_VERSION}/products/count.json`, {
        headers: {
          'X-Shopify-Access-Token': this.accessToken,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.errors?.[0] || 'Failed to fetch product count');
      }

      return {
        success: true,
        count: result.count,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static getAuthUrl(shop, callbackUrl) {
    return shopifyApi.auth.getAuthUrl({
      shop,
      callbackPath: callbackUrl,
      isOnline: true,
    }).toString();
  }

  static async validateAuthCode(code, shop) {
    try {
      const callbackResponse = await shopifyApi.auth.callback({
        rawRequest: {
          query: { shop, code },
        },
      });

      return {
        success: true,
        session: callbackResponse.session,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = ShopifyService;
