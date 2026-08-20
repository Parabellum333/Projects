const axios = require('axios');
const cheerio = require('cheerio');

class SupplierService {
  constructor() {
    this.suppliers = [
      { name: 'Spocket', baseUrl: 'https://www.spocket.co', hasApi: true },
      { name: 'Zendrop', baseUrl: 'https://www.zendrop.com', hasApi: true },
      { name: 'CJdropshipping', baseUrl: 'https://cjdropshipping.com', hasApi: true },
      { name: 'AliExpress', baseUrl: 'https://www.aliexpress.com', hasApi: false },
      { name: 'SaleHoo', baseUrl: 'https://www.salehoo.com', hasApi: false }
    ];
  }

  async searchProduct(query, warehouses = ['US', 'EU', 'UK']) {
    const results = [];
    
    // Search each supplier
    for (const supplier of this.suppliers) {
      try {
        let supplierResults = [];
        
        if (supplier.hasApi && process.env[`${supplier.name.toUpperCase().replace(' ', '_')}_API_KEY`]) {
          // Use API if available
          supplierResults = await this.searchViaApi(supplier, query, warehouses);
        } else {
          // Fallback to mock data for demo (in production, implement actual scraping)
          supplierResults = await this.getMockData(supplier, query, warehouses);
        }
        
        results.push(...supplierResults);
      } catch (error) {
        console.error(`Error searching ${supplier.name}:`, error.message);
      }
    }
    
    // Sort by shipping time and trust score
    return results.sort((a, b) => {
      const shippingDiff = this.parseShippingTime(a.shippingTime) - this.parseShippingTime(b.shippingTime);
      if (shippingDiff !== 0) return shippingDiff;
      return b.trustScore - a.trustScore;
    });
  }

  async searchViaApi(supplier, query, warehouses) {
    // Implementation for actual API calls would go here
    // This is a placeholder for the real implementation
    return [];
  }

  async getMockData(supplier, query, warehouses) {
    // Generate realistic mock data for demonstration
    const mockProducts = [];
    const warehouseLocations = {
      'US': ['California', 'Texas', 'New York', 'Florida'],
      'EU': ['Germany', 'France', 'Spain', 'Poland'],
      'UK': ['London', 'Manchester', 'Birmingham']
    };

    for (const warehouse of warehouses) {
      const locations = warehouseLocations[warehouse] || [warehouse];
      const location = locations[Math.floor(Math.random() * locations.length)];
      
      mockProducts.push({
        id: `${supplier.name}-${Date.now()}-${Math.random()}`,
        supplierName: supplier.name,
        productName: `${query} - ${warehouse} Warehouse`,
        price: (Math.random() * 50 + 10).toFixed(2),
        shippingTime: `${Math.floor(Math.random() * 5 + 2)}-${Math.floor(Math.random() * 10 + 5)} days`,
        warehouseLocation: `${warehouse} (${location})`,
        warehouse: warehouse,
        trustScore: Math.floor(Math.random() * 30 + 70), // 70-100
        productUrl: `${supplier.baseUrl}/product/${query.replace(/\s+/g, '-').toLowerCase()}`,
        imageUrl: `https://via.placeholder.com/200?text=${encodeURIComponent(query)}`,
        inStock: Math.random() > 0.2,
        shippingCost: (Math.random() * 15).toFixed(2)
      });
    }

    return mockProducts;
  }

  parseShippingTime(shippingTime) {
    const match = shippingTime.match(/(\d+)/);
    return match ? parseInt(match[1]) : 999;
  }

  calculateTrustScore(supplier, reviews = 0, yearsInBusiness = 0, responseRate = 0) {
    let score = 50;
    
    // Base score by supplier reputation
    const baseScores = {
      'Spocket': 85,
      'Zendrop': 82,
      'CJdropshipping': 78,
      'AliExpress': 65,
      'SaleHoo': 80
    };
    
    score = baseScores[supplier] || 50;
    
    // Adjust based on metrics
    if (reviews > 1000) score += 10;
    else if (reviews > 500) score += 5;
    
    if (yearsInBusiness > 5) score += 10;
    else if (yearsInBusiness > 2) score += 5;
    
    if (responseRate > 95) score += 5;
    else if (responseRate > 80) score += 3;
    
    return Math.min(score, 100);
  }

  async getProductDetails(url) {
    try {
      // In production, implement actual scraping or API calls
      return {
        url: url,
        title: 'Product Title',
        price: 29.99,
        description: 'Product description',
        images: [],
        variants: [],
        supplier: 'Unknown'
      };
    } catch (error) {
      throw new Error('Failed to fetch product details');
    }
  }
}

module.exports = new SupplierService();
