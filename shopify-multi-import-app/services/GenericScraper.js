const BaseScraper = require('./BaseScraper');
const cheerio = require('cheerio');

class GenericScraper extends BaseScraper {
  async scrapeProduct(url, platform) {
    try {
      const html = await this.fetchPage(url);
      const $ = cheerio.load(html);

      // Extract title (try common selectors)
      let title = this.cleanText($('h1').first().text());
      if (!title || title.length < 5) {
        title = this.cleanText($('[itemprop="name"]').text());
      }
      if (!title || title.length < 5) {
        title = this.cleanText($('.product-title').text());
      }
      if (!title || title.length < 5) {
        title = this.cleanText($('.product-name').text());
      }

      // Extract description
      let description = this.cleanText($('[itemprop="description"]').text());
      if (!description || description.length < 10) {
        description = this.cleanText($('.product-description').text());
      }
      if (!description || description.length < 10) {
        description = this.cleanText($('#description').text());
      }
      if (!description || description.length < 10) {
        description = title; // Fallback to title
      }

      // Extract price
      let price = 0;
      const priceSelectors = [
        '[itemprop="price"]',
        '.price',
        '.product-price',
        '#price',
        '[data-price]',
      ];

      for (const selector of priceSelectors) {
        const priceText = $(selector).first().attr('content') || $(selector).first().text();
        if (priceText) {
          price = this.parsePrice(priceText);
          if (price > 0) break;
        }
      }

      // Extract images
      const images = [];
      
      // Try Open Graph image first
      const ogImage = $('meta[property="og:image"]').attr('content');
      if (ogImage && ogImage.startsWith('http')) {
        images.push(ogImage);
      }

      // Extract from product image containers
      $('img').each((i, img) => {
        const src = $(img).attr('src') || $(img).attr('data-src') || $(img).attr('data-lazy-src');
        if (src && src.startsWith('http') && !images.includes(src)) {
          // Filter out small icons and tracking pixels
          if (!src.includes('icon') && !src.includes('pixel') && !src.includes('tracking')) {
            images.push(src);
          }
        }
      });

      // Limit images
      const uniqueImages = [...new Set(images)].slice(0, 10);

      // Extract variants (basic attempt)
      const variants = [];
      const optionElements = $('.variant-option, .option, .sku-option');
      
      if (optionElements.length > 0) {
        optionElements.each((i, elem) => {
          const variantTitle = this.cleanText($(elem).text());
          if (variantTitle) {
            variants.push({
              title: variantTitle,
              option1: variantTitle.split('-')[0]?.trim() || 'Default',
              price: price,
            });
          }
        });
      }

      // Default variant if none found
      if (variants.length === 0) {
        variants.push({
          title: 'Default',
          option1: 'Default Title',
          price: price,
        });
      }

      return {
        platform: platform || 'generic',
        url,
        title: title || `${platform} Product`,
        description: description || title,
        vendor: platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : 'Unknown',
        productType: 'General',
        price,
        images: uniqueImages,
        variants,
      };
    } catch (error) {
      console.error(`Error scraping ${platform}:`, error.message);
      throw new Error(`Failed to scrape ${platform} product: ${error.message}`);
    }
  }
}

module.exports = GenericScraper;
