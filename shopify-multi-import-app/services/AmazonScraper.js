const BaseScraper = require('./BaseScraper');
const cheerio = require('cheerio');

class AmazonScraper extends BaseScraper {
  async scrapeProduct(url) {
    try {
      const html = await this.fetchPage(url, true); // Use Puppeteer for Amazon
      const $ = cheerio.load(html);

      // Extract title
      const title = this.cleanText($('#productTitle').text() || $('#title').first().text());

      // Extract description
      let description = this.cleanText($('#feature-bullets').text());
      if (!description) {
        description = this.cleanText($('#productDescription').text());
      }

      // Extract price
      let price = 0;
      const priceElement = $('.a-price-whole').first().text();
      const priceFraction = $('.a-price-fraction').first().text();
      if (priceElement) {
        price = parseFloat(`${priceElement}.${priceFraction}`) || 0;
      } else {
        const altPrice = $('#priceblock_ourprice').text() || $('#priceblock_dealprice').text();
        price = this.parsePrice(altPrice);
      }

      // Extract images
      const images = [];
      $('#imgTagWrapperId img').each((i, img) => {
        const src = $(img).attr('src');
        if (src && src.startsWith('http') && !images.includes(src)) {
          images.push(src);
        }
      });
      
      // Also check for image thumbnails
      $('img.image').each((i, img) => {
        const src = $(img).attr('src');
        if (src && src.startsWith('http') && !images.includes(src)) {
          images.push(src);
        }
      });

      // Extract variants (simplified - Amazon variants are complex)
      const variants = [];
      const variationOptions = [];
      
      $('.variation-option').each((i, elem) => {
        const optionText = this.cleanText($(elem).text());
        if (optionText) {
          variationOptions.push(optionText);
        }
      });

      if (variationOptions.length > 0) {
        variationOptions.forEach(opt => {
          variants.push({
            title: opt,
            option1: opt,
            price: price,
          });
        });
      } else {
        variants.push({
          title: 'Default',
          option1: 'Default Title',
          price: price,
        });
      }

      return {
        platform: 'amazon',
        url,
        title: title || 'Amazon Product',
        description: description || title,
        vendor: 'Amazon',
        productType: 'General',
        price,
        images: images.slice(0, 10),
        variants,
      };
    } catch (error) {
      console.error('Error scraping Amazon:', error.message);
      throw new Error(`Failed to scrape Amazon product: ${error.message}`);
    }
  }
}

module.exports = AmazonScraper;
