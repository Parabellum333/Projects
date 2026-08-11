const BaseScraper = require('./BaseScraper');
const cheerio = require('cheerio');

class AliExpressScraper extends BaseScraper {
  async scrapeProduct(url) {
    try {
      const html = await this.fetchPage(url, true); // Use Puppeteer for AliExpress
      const $ = cheerio.load(html);

      const title = this.cleanText($('h1').first().text());
      const description = this.cleanText($('.product-description').text() || $('.feature-section').text());
      
      // Extract price
      let price = 0;
      const priceElement = $('[data-testid="activity-price"]').first().text();
      if (priceElement) {
        price = this.parsePrice(priceElement);
      } else {
        const altPrice = $('.product-price').first().text();
        price = this.parsePrice(altPrice);
      }

      // Extract images
      const images = [];
      $('img').each((i, img) => {
        const src = $(img).attr('src') || $(img).attr('data-lazy-src');
        if (src && src.startsWith('http') && !images.includes(src)) {
          images.push(src);
        }
      });

      // Extract variants (simplified)
      const variants = [];
      $('.sku-item').each((i, elem) => {
        const variantTitle = this.cleanText($(elem).text());
        if (variantTitle) {
          variants.push({
            title: variantTitle,
            option1: variantTitle.split('-')[0]?.trim() || 'Default',
            price: price,
          });
        }
      });

      // If no variants found, create a default one
      if (variants.length === 0) {
        variants.push({
          title: 'Default',
          option1: 'Default Title',
          price: price,
        });
      }

      return {
        platform: 'aliexpress',
        url,
        title: title || 'AliExpress Product',
        description: description || title,
        vendor: 'AliExpress',
        productType: 'General',
        price,
        images: images.slice(0, 10), // Limit to 10 images
        variants,
      };
    } catch (error) {
      console.error('Error scraping AliExpress:', error.message);
      throw new Error(`Failed to scrape AliExpress product: ${error.message}`);
    }
  }
}

module.exports = AliExpressScraper;
