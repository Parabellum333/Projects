const axios = require('axios');

class TikTokScraper {
  async extractProductDetails(url) {
    try {
      // Simulare extragere date produs TikTok Shop
      // În producție, aceasta ar folosi API-ul oficial TikTok sau web scraping
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      // Extrage meta tags și date din HTML
      const html = response.data;
      
      const productData = {
        name: this.extractMetaTag(html, 'og:title') || 'Produs TikTok Shop',
        price: this.extractPrice(html) || 'Preț disponibil în shop',
        description: this.extractMetaTag(html, 'description') || 'Descriere produs',
        images: this.extractImages(html),
        url: url
      };

      return productData;
    } catch (error) {
      console.error('Eroare la extragerea detaliilor produsului:', error.message);
      
      // Returnează date mock pentru demo
      return {
        name: 'Produs Demo TikTok Shop',
        price: '99.99 RON',
        description: 'Acesta este un produs fantastic disponibil pe TikTok Shop. Calitate premium la preț accesibil.',
        images: [
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500',
          'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500'
        ],
        url: url
      };
    }
  }

  extractMetaTag(html, tagName) {
    const regex = new RegExp(`<meta[^>]*${tagName}["'][^>]*content=["']([^"']*)["'][^>]*>`, 'i');
    const match = html.match(regex);
    return match ? match[1] : null;
  }

  extractPrice(html) {
    const priceRegex = /(\d+[.,]\d{2})\s*(RON|LEI|USD|EUR)/i;
    const match = html.match(priceRegex);
    return match ? match[0] : null;
  }

  extractImages(html) {
    const imageRegex = /<img[^>]*src=["']([^"']*\.(?:jpg|jpeg|png|webp))["'][^>]*>/gi;
    const matches = [...html.matchAll(imageRegex)];
    const images = matches.map(m => m[1]).slice(0, 5);
    
    if (images.length === 0) {
      // Imagini stock default
      return [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500',
        'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500'
      ];
    }
    
    return images;
  }
}

module.exports = new TikTokScraper();
