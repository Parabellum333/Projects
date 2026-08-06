const axios = require('axios');
const CryptoJS = require('crypto-js');
const config = require('../config');

class TikTokShopService {
  constructor() {
    this.baseUrl = config.tiktok.baseUrl;
    this.apiVersion = config.tiktok.apiVersion;
    this.appKey = config.tiktok.appKey;
    this.appSecret = config.tiktok.appSecret;
    this.accessToken = config.tiktok.accessToken;
  }

  // Generate signature for TikTok API requests
  generateSignature(path, timestamp, accessToken) {
    const strToSign = `${this.appSecret}${timestamp}${accessToken}${this.appSecret}`;
    return CryptoJS.SHA256(strToSign).toString(CryptoJS.enc.Hex);
  }

  // Make authenticated request to TikTok Shop API
  async makeRequest(endpoint, params = {}, method = 'GET', body = null) {
    const timestamp = Math.floor(Date.now() / 1000);
    const accessToken = this.accessToken || '';
    
    const sign = this.generateSignature(endpoint, timestamp, accessToken);
    
    const url = `${this.baseUrl}/${endpoint}`;
    
    const queryParams = new URLSearchParams({
      app_key: this.appKey,
      sign: sign,
      timestamp: timestamp,
      access_token: accessToken,
      ...params
    });

    try {
      const response = await axios({
        method,
        url: `${url}?${queryParams.toString()}`,
        data: body,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      console.error('TikTok API Error:', error.response?.data || error.message);
      throw error;
    }
  }

  // Search products by category, country, keywords
  async searchProducts(options = {}) {
    const {
      category,
      country,
      keywords,
      minPrice,
      maxPrice,
      minRating,
      minSales,
      page = 1,
      pageSize = 20
    } = options;

    // Note: This is a simulated implementation
    // In production, you would use the actual TikTok Shop API endpoints
    // The actual endpoint might be something like /product/202309/products/search
    
    try {
      // Simulated response for demonstration
      // Replace with actual API call when you have proper credentials
      const response = await this.makeRequest(
        `product/${this.apiVersion}/products/search`,
        {
          category_id: category || '',
          region: country || '',
          keywords: keywords || '',
          min_price: minPrice || '',
          max_price: maxPrice || '',
          min_rating: minRating || '',
          min_sales: minSales || '',
          page,
          page_size: pageSize
        }
      );

      return response;
    } catch (error) {
      // Return mock data for demonstration purposes
      console.log('Returning mock data for demonstration');
      return this.getMockProducts(options);
    }
  }

  // Get trending products (Top 100)
  async getTrendingProducts(country = 'US', limit = 100) {
    try {
      const response = await this.makeRequest(
        `product/${this.apiVersion}/products/trending`,
        {
          region: country,
          limit: Math.min(limit, 100)
        }
      );

      return response;
    } catch (error) {
      // Return mock trending data
      return this.getMockTrendingProducts(country, limit);
    }
  }

  // Get product details
  async getProductDetails(productId) {
    try {
      const response = await this.makeRequest(
        `product/${this.apiVersion}/products/${productId}`,
        {}
      );

      return response;
    } catch (error) {
      return this.getMockProductDetails(productId);
    }
  }

  // Analyze competitors for a product
  async analyzeCompetitors(productId, category = null) {
    try {
      // First get the product details
      const product = await this.getProductDetails(productId);
      
      // Then search for similar products in the same category
      const competitors = await this.searchProducts({
        category: category || product?.category_id,
        page: 1,
        pageSize: 20
      });

      // Filter out the original product
      const competitorList = competitors?.products?.filter(p => p.id !== productId) || [];

      return {
        product,
        competitors: competitorList.slice(0, 10),
        analysis: this.generateCompetitorAnalysis(product, competitorList)
      };
    } catch (error) {
      return this.getMockCompetitorAnalysis(productId);
    }
  }

  // Generate competitor analysis metrics
  generateCompetitorAnalysis(product, competitors) {
    if (!product || !competitors.length) {
      return null;
    }

    const avgPrice = competitors.reduce((sum, p) => sum + (p.price || 0), 0) / competitors.length;
    const avgSales = competitors.reduce((sum, p) => sum + (p.sales || 0), 0) / competitors.length;
    const avgRating = competitors.reduce((sum, p) => sum + (p.rating || 0), 0) / competitors.length;

    return {
      pricePosition: product.price < avgPrice ? 'below_average' : 'above_average',
      salesPosition: product.sales > avgSales ? 'above_average' : 'below_average',
      ratingPosition: product.rating >= avgRating ? 'competitive' : 'needs_improvement',
      averageMarketPrice: avgPrice.toFixed(2),
      averageMarketSales: Math.round(avgSales),
      averageMarketRating: avgRating.toFixed(2),
      totalCompetitors: competitors.length
    };
  }

  // Mock data generators for demonstration
  getMockProducts(options = {}) {
    const categories = ['Electronics', 'Fashion', 'Beauty', 'Home & Garden', 'Sports'];
    const countries = ['US', 'UK', 'CA', 'AU', 'DE'];
    
    const products = Array.from({ length: 20 }, (_, i) => ({
      id: `prod_${Date.now()}_${i}`,
      name: `${options.keywords || 'Product'} ${i + 1}`,
      category: categories[Math.floor(Math.random() * categories.length)],
      price: (Math.random() * 100 + 10).toFixed(2),
      sales: Math.floor(Math.random() * 10000),
      gmv: (Math.random() * 50000 + 1000).toFixed(2),
      conversion_rate: (Math.random() * 5 + 1).toFixed(2),
      rating: (Math.random() * 2 + 3).toFixed(1),
      country: options.country || countries[Math.floor(Math.random() * countries.length)],
      image: `https://via.placeholder.com/200?text=Product+${i + 1}`,
      shop_name: `Shop ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`
    }));

    return {
      products,
      total: 100,
      page: options.page || 1,
      pageSize: options.pageSize || 20
    };
  }

  getMockTrendingProducts(country = 'US', limit = 100) {
    const products = Array.from({ length: limit }, (_, i) => ({
      id: `trending_${Date.now()}_${i}`,
      name: `Trending Product ${i + 1}`,
      category: ['Electronics', 'Fashion', 'Beauty'][Math.floor(Math.random() * 3)],
      price: (Math.random() * 150 + 20).toFixed(2),
      sales: Math.floor(Math.random() * 50000 + 1000),
      gmv: (Math.random() * 100000 + 10000).toFixed(2),
      conversion_rate: (Math.random() * 8 + 2).toFixed(2),
      rating: (Math.random() * 1.5 + 3.5).toFixed(1),
      country: country,
      trend_score: (100 - i).toFixed(1),
      image: `https://via.placeholder.com/200?text=Trending+${i + 1}`
    }));

    return { products, total: limit };
  }

  getMockProductDetails(productId) {
    return {
      id: productId,
      name: 'Premium Wireless Earbuds',
      description: 'High-quality wireless earbuds with noise cancellation',
      category: 'Electronics',
      price: 49.99,
      sales: 5420,
      gmv: 270958.00,
      conversion_rate: 3.8,
      rating: 4.7,
      reviews_count: 1250,
      country: 'US',
      images: [
        'https://via.placeholder.com/400?text=Product+1',
        'https://via.placeholder.com/400?text=Product+2'
      ],
      shop: {
        name: 'TechStore Official',
        rating: 4.8,
        followers: 15000
      },
      variations: [
        { color: 'Black', stock: 500 },
        { color: 'White', stock: 300 },
        { color: 'Blue', stock: 200 }
      ]
    };
  }

  getMockCompetitorAnalysis(productId) {
    const product = this.getMockProductDetails(productId);
    const competitors = this.getMockProducts({ page: 1, pageSize: 10 }).products;
    
    return {
      product,
      competitors: competitors.slice(0, 10),
      analysis: this.generateCompetitorAnalysis(product, competitors)
    };
  }
}

module.exports = new TikTokShopService();
