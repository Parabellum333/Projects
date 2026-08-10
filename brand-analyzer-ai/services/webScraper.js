const axios = require('axios');
const cheerio = require('cheerio');

class WebScraper {
  async scrapeWebsite(url) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      
      // Extrage textul principal
      let content = '';
      $('h1, h2, h3, p, li, span').each((i, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 0) {
          content += text + '\n';
        }
      });

      // Extrage meta descrierea
      const metaDescription = $('meta[name="description"]').attr('content') || '';
      const metaKeywords = $('meta[name="keywords"]').attr('content') || '';

      // Extrage titlul paginii
      const title = $('title').text().trim();

      return {
        success: true,
        url,
        title,
        metaDescription,
        metaKeywords,
        content: content.substring(0, 10000) // Limităm la 10k caractere
      };
    } catch (error) {
      console.error('Eroare la scraparea website-ului:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async scrapeSocialMedia(url) {
    // Pentru social media, încercăm să extragem informații de bază
    // Notă: Majoritatea platformelor sociale au protecții anti-scraping
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      
      let content = '';
      $('title, meta[name="description"], h1, h2, p').each((i, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 0) {
          content += text + '\n';
        }
      });

      return {
        success: true,
        url,
        platform: this.detectPlatform(url),
        content: content.substring(0, 5000)
      };
    } catch (error) {
      console.error('Eroare la scraparea social media:', error.message);
      return {
        success: false,
        url,
        platform: this.detectPlatform(url),
        error: error.message
      };
    }
  }

  detectPlatform(url) {
    if (url.includes('facebook.com')) return 'Facebook';
    if (url.includes('instagram.com')) return 'Instagram';
    if (url.includes('twitter.com') || url.includes('x.com')) return 'Twitter/X';
    if (url.includes('linkedin.com')) return 'LinkedIn';
    if (url.includes('tiktok.com')) return 'TikTok';
    if (url.includes('youtube.com')) return 'YouTube';
    return 'Unknown';
  }
}

module.exports = new WebScraper();
