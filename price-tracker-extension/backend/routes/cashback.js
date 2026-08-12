const express = require('express');
const CashbackService = require('../services/cashbackService');
const DatabaseService = require('../models/database');

class CashbackRoutes {
  constructor(db, cashbackService) {
    this.router = express.Router();
    this.db = db;
    this.cashbackService = cashbackService;
    
    this.setupRoutes();
  }

  setupRoutes() {
    // Obține oferte cashback pentru un URL
    this.router.post('/cashback/offers', async (req, res) => {
      try {
        const { url, category } = req.body;
        
        if (!url) {
          return res.status(400).json({ 
            success: false, 
            error: 'URL-ul produsului este obligatoriu' 
          });
        }
        
        // Obține oferte de la serviciul cashback
        const offers = await this.cashbackService.getCashbackOffers(url, category);
        
        // Salvează ofertele în baza de date
        for (const offer of offers) {
          this.db.saveCashbackOffer(
            url,
            offer.provider,
            offer.rate,
            offer.description,
            offer.affiliateLink
          );
        }
        
        res.json({ 
          success: true, 
          offers,
          count: offers.length
        });
      } catch (error) {
        console.error('Error getting cashback offers:', error);
        res.status(500).json({ 
          success: false, 
          error: error.message,
          offers: []
        });
      }
    });

    // Obține toți providerii de cashback
    this.router.get('/cashback/providers', (req, res) => {
      try {
        const providers = [
          { name: 'Rakuten', description: 'Cashback global', active: true },
          { name: 'CJ Affiliate', description: 'Rețea afiliere internațională', active: true },
          { name: '2Performant', description: 'Platformă afiliere România', active: true },
          { name: 'ProfitShare', description: 'Network afiliere RO', active: true },
          { name: '7Pixels', description: 'Affiliate network', active: true }
        ];
        
        res.json({ success: true, providers });
      } catch (error) {
        console.error('Error getting providers:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Obține cele mai bune oferte cashback
    this.router.get('/cashback/top-offers', (req, res) => {
      try {
        const limit = parseInt(req.query.limit) || 10;
        
        // Query pentru cele mai mari rate de cashback
        const stmt = this.db.db.prepare(`
          SELECT provider, AVG(rate) as avg_rate, COUNT(*) as offer_count
          FROM cashback_offers
          GROUP BY provider
          ORDER BY avg_rate DESC
          LIMIT ?
        `);
        
        const topOffers = stmt.all(limit);
        
        res.json({ 
          success: true, 
          topOffers 
        });
      } catch (error) {
        console.error('Error getting top offers:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Verifică dacă există cashback pentru un domeniu
    this.router.get('/cashback/check/:domain', (req, res) => {
      try {
        const { domain } = req.params;
        
        const stmt = this.db.db.prepare(`
          SELECT DISTINCT provider, rate, description
          FROM cashback_offers
          WHERE product_url LIKE ?
          ORDER BY rate DESC
        `);
        
        const offers = stmt.all(`%${domain}%`);
        
        res.json({ 
          success: true, 
          domain,
          hasCashback: offers.length > 0,
          offers
        });
      } catch (error) {
        console.error('Error checking cashback:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  getRouter() {
    return this.router;
  }
}

module.exports = CashbackRoutes;
