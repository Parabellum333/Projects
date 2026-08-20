const express = require('express');
const DatabaseService = require('../models/database');
const CashbackService = require('../services/cashbackService');
const PriceScraperService = require('../services/scraperService');

class ProductRoutes {
  constructor(db, cashbackService, scraperService) {
    this.router = express.Router();
    this.db = db;
    this.cashbackService = cashbackService;
    this.scraperService = scraperService;
    
    this.setupRoutes();
  }

  setupRoutes() {
    // Obține toate produsele
    this.router.get('/products', (req, res) => {
      try {
        const products = this.db.getAllProducts();
        
        // Adaugă istoric recent pentru fiecare produs
        const productsWithHistory = products.map(product => {
          const history = this.db.getPriceHistory(product.id, 7);
          return {
            ...product,
            recentHistory: history
          };
        });
        
        res.json({ success: true, products: productsWithHistory });
      } catch (error) {
        console.error('Error getting products:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Obține un produs după ID
    this.router.get('/products/:id', (req, res) => {
      try {
        const product = this.db.getProductById(req.params.id);
        
        if (!product) {
          return res.status(404).json({ success: false, error: 'Produs negăsit' });
        }
        
        const history = this.db.getPriceHistory(product.id);
        
        res.json({ 
          success: true, 
          product: {
            ...product,
            priceHistory: history
          }
        });
      } catch (error) {
        console.error('Error getting product:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Verifică prețul curent al unui produs
    this.router.get('/products/:id/price', async (req, res) => {
      try {
        const product = this.db.getProductById(req.params.id);
        
        if (!product) {
          return res.status(404).json({ success: false, error: 'Produs negăsit' });
        }
        
        const priceData = await this.scraperService.checkPrice(product.url, product.current_price);
        
        if (priceData) {
          // Actualizează prețul în baza de date
          this.db.insertProduct({
            id: product.id,
            name: product.name,
            url: product.url,
            currentPrice: priceData.currentPrice,
            targetPrice: product.target_price
          });
          
          // Adaugă în istoric dacă prețul s-a schimbat
          if (priceData.changed) {
            this.db.addPriceHistory(product.id, priceData.currentPrice);
          }
        }
        
        res.json({
          success: true,
          currentPrice: priceData?.currentPrice || product.current_price,
          previousPrice: product.current_price,
          changed: priceData?.changed || false,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error checking price:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Adaugă un produs nou
    this.router.post('/products', async (req, res) => {
      try {
        const { id, name, url, currentPrice, price, targetPrice, image } = req.body;
        
        if (!url) {
          return res.status(400).json({ success: false, error: 'URL-ul este obligatoriu' });
        }

        // Încearcă să extragă informații dacă nu sunt furnizate
        let productData = { id, name, url, currentPrice: currentPrice || price, targetPrice, image };
        
        if (!name || !productData.currentPrice) {
          try {
            const scrapedData = await this.scraperService.extractProductInfo(url);
            productData.name = productData.name || scrapedData.name;
            productData.currentPrice = productData.currentPrice || scrapedData.price;
            productData.image = productData.image || scrapedData.image;
          } catch (scrapeError) {
            console.warn('Could not scrape product info, using provided data');
          }
        }

        // Validează datele minime
        if (!productData.name || !productData.currentPrice) {
          return res.status(400).json({ 
            success: false, 
            error: 'Numele și prețul produsului sunt obligatorii' 
          });
        }

        // Salvează în baza de date
        this.db.insertProduct(productData);
        
        // Adaugă intrare în istoricul prețurilor
        this.db.addPriceHistory(productData.id, productData.currentPrice);
        
        // Obține oferte cashback
        const offers = await this.cashbackService.getCashbackOffers(url);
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
          message: 'Produs adăugat cu succes',
          product: productData
        });
      } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Șterge un produs
    this.router.delete('/products/:id', (req, res) => {
      try {
        const result = this.db.deleteProduct(req.params.id);
        
        if (result.changes === 0) {
          return res.status(404).json({ success: false, error: 'Produs negăsit' });
        }
        
        res.json({ success: true, message: 'Produs șters cu succes' });
      } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Extrage informații despre un produs din URL
    this.router.post('/products/extract', async (req, res) => {
      try {
        const { url } = req.body;
        
        if (!url) {
          return res.status(400).json({ error: 'URL-ul este obligatoriu' });
        }
        
        const productInfo = await this.scraperService.extractProductInfo(url);
        
        res.json(productInfo);
      } catch (error) {
        console.error('Error extracting product info:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Obține istoricul prețurilor pentru un produs
    this.router.get('/products/:id/history', (req, res) => {
      try {
        const days = parseInt(req.query.days) || 30;
        const history = this.db.getPriceHistory(req.params.id, days);
        
        res.json({ 
          success: true, 
          productId: req.params.id,
          history 
        });
      } catch (error) {
        console.error('Error getting price history:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  getRouter() {
    return this.router;
  }
}

module.exports = ProductRoutes;
