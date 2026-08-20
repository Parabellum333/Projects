const axios = require('axios');
const puppeteer = require('puppeteer');

class AliExpressScraperService {
  constructor() {
    this.baseUrl = 'https://www.aliexpress.com';
    this.delay = parseInt(process.env.SCRAPING_DELAY) || 2000;
    this.maxRetries = parseInt(process.env.MAX_RETRIES) || 3;
  }

  // Scrape product information from AliExpress URL
  async scrapeProduct(url) {
    let browser;
    try {
      browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu'
        ]
      });

      const page = await browser.newPage();
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

      // Navigate to the product page
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      // Wait for product data to load
      await page.waitForSelector('.product-title', { timeout: 10000 }).catch(() => {});

      // Extract product information
      const productData = await page.evaluate(() => {
        // Try to get data from structured data or page elements
        const getProductTitle = () => {
          const titleElement = document.querySelector('.product-title') || 
                              document.querySelector('h1') ||
                              document.querySelector('[data-testid="product-title"]');
          return titleElement ? titleElement.textContent.trim() : 'Unknown Product';
        };

        const getPrice = () => {
          const priceElement = document.querySelector('.price-current') ||
                              document.querySelector('[data-testid="product-price"]') ||
                              document.querySelector('.product-price-value');
          if (priceElement) {
            const text = priceElement.textContent.trim();
            const match = text.match(/[\d.,]+/);
            return match ? parseFloat(match[0].replace(',', '')) : 0;
          }
          return 0;
        };

        const getDescription = () => {
          const descElement = document.querySelector('.product-description') ||
                             document.querySelector('[data-testid="product-description"]') ||
                             document.querySelector('.description');
          return descElement ? descElement.textContent.trim().substring(0, 5000) : '';
        };

        const getImages = () => {
          const images = [];
          const imgElements = document.querySelectorAll('.product-image img, .gallery-img img, img[src*="product"]');
          imgElements.forEach(img => {
            const src = img.src || img.dataset.src;
            if (src && !images.includes(src)) {
              images.push(src);
            }
          });
          return images.slice(0, 10); // Limit to 10 images
        };

        const getVariants = () => {
          const variants = [];
          const variantElements = document.querySelectorAll('.sku-property-item, .product-variant');
          variantElements.forEach(el => {
            const name = el.getAttribute('data-sku-name') || el.textContent.trim();
            const id = el.getAttribute('data-sku-id') || Math.random().toString(36).substr(2, 9);
            if (name) {
              variants.push({ name, id });
            }
          });
          return variants;
        };

        const getInventory = () => {
          const inventoryElement = document.querySelector('.product-inventory') ||
                                  document.querySelector('[data-testid="product-inventory"]');
          if (inventoryElement) {
            const text = inventoryElement.textContent;
            const match = text.match(/(\d+)/);
            return match ? parseInt(match[1]) : 100;
          }
          return 100; // Default inventory
        };

        const getVendor = () => {
          const vendorElement = document.querySelector('.store-name') ||
                               document.querySelector('[data-testid="store-name"]') ||
                               document.querySelector('.seller-info');
          return vendorElement ? vendorElement.textContent.trim() : 'AliExpress Vendor';
        };

        return {
          title: getProductTitle(),
          price: getPrice(),
          description: getDescription(),
          images: getImages(),
          variants: getVariants(),
          inventory: getInventory(),
          vendor: getVendor(),
          sourceUrl: window.location.href
        };
      });

      return { success: true, data: productData };
    } catch (error) {
      console.error('Error scraping AliExpress product:', error.message);
      return { success: false, error: error.message };
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  // Alternative method using API (if available)
  async fetchProductViaAPI(productId) {
    try {
      // This is a placeholder - AliExpress doesn't have a public API
      // You would need to use their affiliate API or a third-party service
      const response = await axios.get(`${this.baseUrl}/item/${productId}.html`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      // Parse the HTML response (simplified)
      return { success: true, data: { productId } };
    } catch (error) {
      console.error('Error fetching product via API:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Search for products on AliExpress
  async searchProducts(query, page = 1) {
    let browser;
    try {
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

      const searchUrl = `${this.baseUrl}/wholesale/${encodeURIComponent(query)}.html?page=${page}`;
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });

      const products = await page.evaluate(() => {
        const items = [];
        const productElements = document.querySelectorAll('.list-item, .product-item');
        
        productElements.forEach(el => {
          const titleEl = el.querySelector('.product-title, .title');
          const priceEl = el.querySelector('.price, .product-price');
          const imageEl = el.querySelector('img');
          const linkEl = el.querySelector('a[href*="/item/"]');

          if (titleEl && priceEl) {
            items.push({
              title: titleEl.textContent.trim(),
              price: priceEl.textContent.trim(),
              image: imageEl ? (imageEl.src || imageEl.dataset.src) : null,
              url: linkEl ? linkEl.href : null
            });
          }
        });

        return items.slice(0, 20);
      });

      return { success: true, data: products };
    } catch (error) {
      console.error('Error searching products:', error.message);
      return { success: false, error: error.message };
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  // Extract product ID from AliExpress URL
  extractProductId(url) {
    const patterns = [
      /\/item\/(\d+)\.html/,
      /\/product\/(\d+)\.html/,
      /itemId=(\d+)/,
      /product_id=(\d+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  }
}

module.exports = AliExpressScraperService;
