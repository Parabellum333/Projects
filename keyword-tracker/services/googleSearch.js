const axios = require('axios');

class GoogleSearchService {
  constructor() {
    this.apiKey = process.env.GOOGLE_API_KEY;
    this.cx = process.env.GOOGLE_CX;
    this.baseUrl = 'https://www.googleapis.com/customsearch/v1';
  }

  async search(keyword, location = 'Romania') {
    try {
      const params = {
        key: this.apiKey,
        cx: this.cx,
        q: keyword,
        num: 10,
        gl: 'ro', // Romania
        lr: 'lang_ro'
      };

      const response = await axios.get(this.baseUrl, { params });
      
      if (!response.data.items || response.data.items.length === 0) {
        return { position: null, url: null, results: [] };
      }

      // Return first result position (we assume we're tracking the user's site)
      const results = response.data.items.map((item, index) => ({
        position: index + 1,
        title: item.title,
        url: item.link,
        snippet: item.snippet
      }));

      return {
        position: results[0]?.position || null,
        url: results[0]?.url || null,
        results: results
      };
    } catch (error) {
      console.error(`Google Search API error for "${keyword}":`, error.message);
      
      // Fallback to mock data for development
      if (process.env.NODE_ENV === 'development') {
        return this.getMockData(keyword);
      }
      
      throw error;
    }
  }

  getMockData(keyword) {
    // Mock data for development/testing
    const mockPositions = {
      [keyword.toLowerCase()]: Math.floor(Math.random() * 20) + 1
    };
    
    return {
      position: mockPositions[keyword.toLowerCase()] || Math.floor(Math.random() * 30) + 1,
      url: `https://example.com/${keyword.replace(/\s+/g, '-')}`,
      results: []
    };
  }
}

module.exports = new GoogleSearchService();
