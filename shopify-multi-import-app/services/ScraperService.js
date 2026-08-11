const AliExpressScraper = require('./AliExpressScraper');
const AmazonScraper = require('./AmazonScraper');
const GenericScraper = require('./GenericScraper');

class ScraperService {
  constructor() {
    this.scrapers = {
      aliexpress: new AliExpressScraper(),
      amazon: new AmazonScraper(),
      alibaba: new GenericScraper(),
      temu: new GenericScraper(),
      shein: new GenericScraper(),
      ebay: new GenericScraper(),
    };
  }

  detectPlatform(url) {
    const urlLower = url.toLowerCase();
    
    if (urlLower.includes('aliexpress.com')) return 'aliexpress';
    if (urlLower.includes('alibaba.com')) return 'alibaba';
    if (urlLower.includes('temu.com')) return 'temu';
    if (urlLower.includes('shein.com')) return 'shein';
    if (urlLower.includes('amazon.')) return 'amazon';
    if (urlLower.includes('ebay.')) return 'ebay';
    
    return 'generic';
  }

  async scrapeProduct(url) {
    const platform = this.detectPlatform(url);
    const scraper = this.scrapers[platform] || this.scrapers.generic;
    
    console.log(`Scraping product from ${platform}: ${url}`);
    
    try {
      const productData = await scraper.scrapeProduct(url, platform);
      return {
        success: true,
        data: productData,
        platform,
      };
    } catch (error) {
      console.error('Scraping error:', error.message);
      return {
        success: false,
        error: error.message,
        platform,
      };
    }
  }

  async scrapeMultipleUrls(urls) {
    const results = [];
    
    for (const url of urls) {
      try {
        const result = await this.scrapeProduct(url);
        results.push({
          url,
          ...result,
        });
      } catch (error) {
        results.push({
          url,
          success: false,
          error: error.message,
        });
      }
    }
    
    return results;
  }
}

module.exports = ScraperService;
