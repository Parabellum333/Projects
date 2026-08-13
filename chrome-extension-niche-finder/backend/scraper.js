const axios = require('axios');
const puppeteer = require('puppeteer');

class ChromeWebStoreScraper {
  constructor(options = {}) {
    this.baseUrl = 'https://chromewebstore.google.com';
    this.requestDelay = options.requestDelay || 1000;
    this.maxConcurrent = options.maxConcurrent || 5;
  }

  // Scanează Chrome Web Store pentru extensii
  async scanCategories(categories) {
    const allExtensions = [];
    
    console.log(`Începe scanarea a ${categories.length} categorii...`);
    
    for (const category of categories) {
      try {
        console.log(`Scanează categoria: ${category}`);
        const extensions = await this.scrapeCategory(category);
        allExtensions.push(...extensions);
        
        // Delay între request-uri
        await this.delay(this.requestDelay);
      } catch (error) {
        console.error(`Eroare la scanarea categoriei ${category}:`, error.message);
      }
    }
    
    return allExtensions;
  }

  // Scrape o categorie specifică
  async scrapeCategory(category) {
    const extensions = [];
    let page = 1;
    let hasMore = true;

    while (hasMore && page <= 3) { // Limităm la 3 pagini per categorie
      try {
        const url = `${this.baseUrl}/category/${category}?page=${page}`;
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9'
          }
        });

        // Parse HTML pentru a extrage extensiile
        const parsedExtensions = this.parseExtensionsList(response.data, category);
        
        if (parsedExtensions.length === 0) {
          hasMore = false;
        } else {
          extensions.push(...parsedExtensions);
          page++;
        }

        await this.delay(this.requestDelay);
      } catch (error) {
        console.error(`Eroare la pagina ${page} din categoria ${category}:`, error.message);
        hasMore = false;
      }
    }

    return extensions;
  }

  // Parse HTML pentru extensii
  parseExtensionsList(html, category) {
    const extensions = [];
    const extensionRegex = /<div[^>]*class="[^"]*extension[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
    
    let match;
    while ((match = extensionRegex.exec(html)) !== null) {
      const extHtml = match[1];
      
      // Extrage informațiile din HTML
      const nameMatch = extHtml.match(/<h3[^>]*>([^<]+)<\/h3>/i);
      const usersMatch = extHtml.match(/(\d+(?:,\d+)*)\s*(?:users|utilizatori)/i);
      const ratingMatch = extHtml.match(/(\d+\.\d+)\s*stars/i);
      const dateMatch = extHtml.match(/Updated\s+(\w+\s+\d+,\s+\d+)/i);

      if (nameMatch) {
        extensions.push({
          id: this.generateId(nameMatch[1]),
          name: this.cleanText(nameMatch[1]),
          users: this.parseUsers(usersMatch ? usersMatch[1] : '0'),
          lastUpdated: dateMatch ? this.parseDate(dateMatch[1]) : new Date().toISOString().split('T')[0],
          category: category,
          rating: ratingMatch ? parseFloat(ratingMatch[1]) : 0,
          estimatedRevenue: 0 // Va fi calculat mai târziu
        });
      }
    }

    return extensions;
  }

  // Scraping avansat cu Puppeteer pentru JavaScript rendering
  async scrapeWithPuppeteer(category) {
    const extensions = [];
    let browser;

    try {
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
      
      const url = `${this.baseUrl}/category/${category}`;
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      // Așteaptă încărcarea extensiilor
      await page.waitForSelector('[data-id]', { timeout: 10000 });

      // Extrage datele
      const extensionData = await page.evaluate(() => {
        const items = document.querySelectorAll('[data-id]');
        return Array.from(items).map(item => ({
          id: item.getAttribute('data-id'),
          name: item.querySelector('h3')?.textContent?.trim() || '',
          users: item.querySelector('.user-count')?.textContent?.trim() || '0',
          rating: parseFloat(item.querySelector('.rating')?.textContent?.trim() || '0'),
          lastUpdated: item.querySelector('.updated-date')?.textContent?.trim() || ''
        })).filter(item => item.name);
      });

      extensions.push(...extensionData);
    } catch (error) {
      console.error('Eroare Puppeteer:', error.message);
    } finally {
      if (browser) {
        await browser.close();
      }
    }

    return extensions;
  }

  // Generează un ID unic pentru extensie
  generateId(name) {
    return 'ext_' + name.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 50);
  }

  // Curăță textul
  cleanText(text) {
    return text.replace(/\s+/g, ' ').trim();
  }

  // Parse numărul de utilizatori
  parseUsers(usersStr) {
    if (!usersStr) return 0;
    
    const clean = usersStr.replace(/,/g, '');
    const num = parseFloat(clean);
    
    if (usersStr.toLowerCase().includes('m')) {
      return Math.round(num * 1000000);
    } else if (usersStr.toLowerCase().includes('k')) {
      return Math.round(num * 1000);
    }
    
    return Math.round(num);
  }

  // Parse data
  parseDate(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return new Date().toISOString().split('T')[0];
    }
    return date.toISOString().split('T')[0];
  }

  // Calculează venitul estimat
  calculateEstimatedRevenue(users, revenuePerUser = 0.05) {
    // Estimare bazată pe numărul de utilizatori
    // Presupune că 5% dintre utilizatori fac donații/cumpără premium
    // Valoarea medie per utilizator plătitor: $1/lună
    return Math.round(users * revenuePerUser * 100) / 100;
  }

  // Delay utilitar
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Obține detalii despre o extensie specifică
  async getExtensionDetails(extensionId) {
    try {
      const url = `${this.baseUrl}/detail/${extensionId}`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      return this.parseExtensionDetail(response.data);
    } catch (error) {
      console.error(`Eroare la obținerea detaliilor pentru ${extensionId}:`, error.message);
      return null;
    }
  }

  // Parse detalii extensie
  parseExtensionDetail(html) {
    // Implementare similară cu parseExtensionsList
    // dar pentru pagina de detalii
    return {
      id: '',
      name: '',
      users: 0,
      lastUpdated: '',
      category: '',
      rating: 0,
      description: '',
      developer: ''
    };
  }
}

module.exports = ChromeWebStoreScraper;
