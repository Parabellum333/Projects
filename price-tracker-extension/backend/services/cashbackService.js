const axios = require('axios');
const cheerio = require('cheerio');

class CashbackService {
  constructor(apiKeys) {
    this.rakutenKey = apiKeys.rakuten;
    this.cjKey = apiKeys.cjAffiliate;
    this.baseUrls = {
      rakuten: 'https://api.rakuten.com',
      cj: 'https://commissions.api.cj.com'
    };
  }

  // Obține oferte cashback pentru un URL de produs
  async getCashbackOffers(productUrl, productCategory = null) {
    const offers = [];

    // Încearcă să obțină oferte de la mai mulți provideri
    try {
      const [rakutenOffers, cjOffers, genericOffers] = await Promise.allSettled([
        this.getRakutenOffers(productUrl, productCategory),
        this.getCJOffers(productUrl, productCategory),
        this.getGenericCashbackSites(productUrl)
      ]);

      if (rakutenOffers.status === 'fulfilled' && rakutenOffers.value.length > 0) {
        offers.push(...rakutenOffers.value);
      }

      if (cjOffers.status === 'fulfilled' && cjOffers.value.length > 0) {
        offers.push(...cjOffers.value);
      }

      if (genericOffers.status === 'fulfilled' && genericOffers.value.length > 0) {
        offers.push(...genericOffers.value);
      }
    } catch (error) {
      console.error('Error fetching cashback offers:', error);
    }

    // Sortează după rată descrescătoare
    return offers.sort((a, b) => b.rate - a.rate);
  }

  // Rakuten API
  async getRakutenOffers(productUrl, category) {
    if (!this.rakutenKey) {
      return this.getMockRakutenOffers(productUrl);
    }

    try {
      const response = await axios.get(`${this.baseUrls.rakuten}/cashback/offers`, {
        headers: {
          'Authorization': `Bearer ${this.rakutenKey}`,
          'Content-Type': 'application/json'
        },
        params: {
          url: productUrl,
          category: category
        }
      });

      return response.data.offers?.map(offer => ({
        provider: 'Rakuten',
        rate: offer.cashbackRate || offer.rate,
        description: offer.description,
        affiliateLink: offer.affiliateUrl,
        validUntil: offer.validUntil
      })) || [];
    } catch (error) {
      console.error('Rakuten API error:', error.message);
      return this.getMockRakutenOffers(productUrl);
    }
  }

  // CJ Affiliate API
  async getCJOffers(productUrl, category) {
    if (!this.cjKey) {
      return [];
    }

    try {
      const response = await axios.get(`${this.baseUrls.cj}/v1/offers`, {
        headers: {
          'Authorization': `Bearer ${this.cjKey}`,
          'Content-Type': 'application/json'
        },
        params: {
          advertiser_domain: this.extractDomain(productUrl)
        }
      });

      return response.data.offers?.map(offer => ({
        provider: 'CJ Affiliate',
        rate: offer.commissionRate,
        description: offer.offerDescription,
        affiliateLink: offer.clickUrl,
        validUntil: offer.endDate
      })) || [];
    } catch (error) {
      console.error('CJ API error:', error.message);
      return [];
    }
  }

  // Site-uri populare de cashback în România
  async getGenericCashbackSites(productUrl) {
    const domain = this.extractDomain(productUrl);
    const mockOffers = [];

    // Verifică magazine partenere comune
    const cashbackPartners = {
      'emedonline.ro': { rate: 3.5, provider: '2Performant' },
      'elefant.ro': { rate: 2.5, provider: '2Performant' },
      'altex.ro': { rate: 1.5, provider: 'ProfitShare' },
      'mediafax.ro': { rate: 4.0, provider: '7Pixels' },
      'emag.ro': { rate: 2.0, provider: 'ProfitShare' },
      'flanco.ro': { rate: 2.5, provider: '2Performant' },
      'dedeman.ro': { rate: 3.0, provider: 'ProfitShare' },
      'libris.ro': { rate: 5.0, provider: '2Performant' },
      'notino.ro': { rate: 4.5, provider: 'ProfitShare' },
      'zooplus.ro': { rate: 6.0, provider: '2Performant' }
    };

    for (const [partnerDomain, info] of Object.entries(cashbackPartners)) {
      if (domain.includes(partnerDomain)) {
        mockOffers.push({
          provider: info.provider,
          rate: info.rate,
          description: `Câștigă ${info.rate}% cashback la ${partnerDomain}`,
          affiliateLink: `https://cashback.example.com/go/${partnerDomain}`
        });
      }
    }

    // Adaugă oferte generice dacă nu sunt oferte specifice
    if (mockOffers.length === 0) {
      mockOffers.push({
        provider: 'Cashback Generic',
        rate: 1.0,
        description: 'Cashback standard disponibil',
        affiliateLink: null
      });
    }

    return mockOffers;
  }

  // Mock offers pentru demo/testare
  getMockRakutenOffers(productUrl) {
    return [
      {
        provider: 'Rakuten (Demo)',
        rate: 3.0 + Math.random() * 5,
        description: 'Cashback disponibil pentru acest produs',
        affiliateLink: null
      }
    ];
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

  // Detectează categoria produsului
  detectCategory(productUrl, productName = '') {
    const text = (productUrl + ' ' + productName).toLowerCase();
    
    if (text.includes('electron') || text.includes('telefon') || text.includes('laptop')) {
      return 'electronics';
    } else if (text.includes('carte') || text.includes('book')) {
      return 'books';
    } else if (text.includes('haine') || text.includes('fashion') || text.includes('îmbrăcăminte')) {
      return 'fashion';
    } else if (text.includes('casă') || text.includes('home') || text.includes('mobil')) {
      return 'home';
    } else if (text.includes('beauty') || text.includes('cosmetic')) {
      return 'beauty';
    }
    
    return 'general';
  }
}

module.exports = CashbackService;
