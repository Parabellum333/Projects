const axios = require('axios');
const cheerio = require('cheerio');

class PriceScraperService {
  constructor(config) {
    this.userAgent = config.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
    this.timeout = config.timeout || 5000;
    
    // Selectoare specifice pentru magazine populare în România
    this.storeSelectors = {
      'emag.ro': {
        price: '.product-new-price .money-value, [data-testid="product-page-price-integer"]',
        name: 'h1.pdp-product-title, h1.product-title',
        image: '.carousel-images img.active, #product-image'
      },
      'altex.ro': {
        price: '.ProductHeader_price, .price-current',
        name: '.ProductHeader_title h1',
        image: '.ProductGallery-image img'
      },
      'elefant.ro': {
        price: '.price .value, .product-price',
        name: '.product-info h1',
        image: '#main_image'
      },
      'libris.ro': {
        price: '.price_new, .product-price',
        name: '.product-name h1',
        image: '.product-image img'
      },
      'dedeman.ro': {
        price: '.price-value, .product-price',
        name: '.product-detail h1',
        image: '.product-img img'
      }
    };
  }

  // Extrage informații despre produs din URL
  async extractProductInfo(url) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ro-RO,ro;q=0.9,en;q=0.8'
        },
        timeout: this.timeout,
        maxRedirects: 5
      });

      const $ = cheerio.load(response.data);
      const domain = this.extractDomain(url);
      
      // Încearcă selectoare specifice magazinului
      let selectors = this.storeSelectors[domain];
      
      // Dacă nu există selectoare specifice, folosește selectoare generice
      if (!selectors) {
        selectors = this.getGenericSelectors();
      }

      const productInfo = {
        url: url,
        name: this.extractText($, selectors.name),
        price: this.extractPrice($, selectors.price),
        image: this.extractImage($, selectors.image, url),
        scrapedAt: new Date().toISOString()
      };

      // Validare minimă
      if (!productInfo.name && !productInfo.price) {
        throw new Error('Nu s-au putut extrage informațiile produsului');
      }

      return productInfo;
    } catch (error) {
      console.error(`Error scraping ${url}:`, error.message);
      throw error;
    }
  }

  // Verifică prețul curent pentru un produs
  async checkPrice(url, storedPrice) {
    try {
      const productInfo = await this.extractProductInfo(url);
      
      return {
        currentPrice: productInfo.price,
        previousPrice: storedPrice,
        changed: productInfo.price !== storedPrice,
        decreased: productInfo.price < storedPrice,
        difference: storedPrice ? storedPrice - productInfo.price : 0,
        percentageChange: storedPrice ? ((storedPrice - productInfo.price) / storedPrice * 100).toFixed(2) : 0,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Error checking price for ${url}:`, error.message);
      return null;
    }
  }

  // Extrage text din element
  extractText($, selector) {
    const element = $(selector).first();
    if (element.length) {
      return element.text().trim() || element.attr('content')?.trim() || '';
    }
    return '';
  }

  // Extrage preț și convertește la număr
  extractPrice($, selector) {
    const element = $(selector).first();
    if (element.length) {
      let priceText = element.text().trim() || element.attr('content')?.trim() || '';
      
      // Extrage doar cifrele și separatorii zecimali
      const priceMatch = priceText.match(/[\d]+[,.]?[\d]*/);
      if (priceMatch) {
        const priceStr = priceMatch[0].replace(',', '.');
        return parseFloat(priceStr) || 0;
      }
    }
    return 0;
  }

  // Extrage URL-ul imaginii
  extractImage($, selector, baseUrl) {
    const element = $(selector).first();
    if (element.length) {
      let imgUrl = element.attr('src') || element.attr('content') || '';
      
      if (imgUrl) {
        // Convertește URL relativ la absolut
        if (imgUrl.startsWith('/')) {
          const urlObj = new URL(baseUrl);
          imgUrl = `${urlObj.protocol}//${urlObj.host}${imgUrl}`;
        } else if (imgUrl.startsWith('//')) {
          imgUrl = `https:${imgUrl}`;
        }
        return imgUrl;
      }
    }
    return null;
  }

  // Selectoare generice pentru site-uri necunoscute
  getGenericSelectors() {
    return {
      name: 'h1, .product-title, .product-name, [itemprop="name"], title',
      price: '[itemprop="price"], .price, .product-price, .current-price, .sale-price',
      image: '[itemprop="image"], .product-image img, .main-image img, #product-image, og:image'
    };
  }

  // Extrage domeniul din URL
  extractDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return '';
    }
  }

  // Detectează tipul de magazin
  detectStore(url) {
    const domain = this.extractDomain(url);
    
    for (const storeDomain of Object.keys(this.storeSelectors)) {
      if (domain.includes(storeDomain)) {
        return storeDomain;
      }
    }
    
    return 'unknown';
  }
}

module.exports = PriceScraperService;
