require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');
const fs = require('fs');

const DatabaseService = require('./models/database');
const CashbackService = require('./services/cashbackService');
const PriceScraperService = require('./services/scraperService');
const ProductRoutes = require('./routes/products');
const CashbackRoutes = require('./routes/cashback');

// Configurare
const PORT = process.env.PORT || 3001;
const DB_PATH = process.env.DATABASE_PATH || './data/prices.db';

// Asigură-te că directorul data există
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Inițializare database
const db = new DatabaseService(DB_PATH);

// Inițializare servicii
const cashbackService = new CashbackService({
  rakuten: process.env.RAKUTEN_API_KEY,
  cjAffiliate: process.env.CJ_AFFILIATE_API_KEY
});

const scraperService = new PriceScraperService({
  userAgent: process.env.USER_AGENT,
  timeout: parseInt(process.env.REQUEST_TIMEOUT) || 5000
});

// Inițializare Express
const app = express();

// Middleware
app.use(cors({
  origin: ['chrome-extension://*'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Setup routes
const productRoutes = new ProductRoutes(db, cashbackService, scraperService);
const cashbackRoutes = new CashbackRoutes(db, cashbackService);

app.use('/api', productRoutes.getRouter());
app.use('/api', cashbackRoutes.getRouter());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Task programat pentru verificare prețuri
cron.schedule('*/30 * * * *', async () => {
  console.log('Running scheduled price check...');
  
  try {
    const products = db.getAllProducts();
    
    for (const product of products) {
      try {
        const priceData = await scraperService.checkPrice(product.url, product.current_price);
        
        if (priceData && priceData.changed) {
          // Actualizează prețul în baza de date
          db.insertProduct({
            id: product.id,
            name: product.name,
            url: product.url,
            currentPrice: priceData.currentPrice,
            targetPrice: product.target_price
          });
          
          // Adaugă în istoric
          db.addPriceHistory(product.id, priceData.currentPrice);
          
          // Verifică dacă a scăzut sub prețul țintă
          if (product.target_price && priceData.currentPrice <= product.target_price) {
            console.log(`🎉 Preț țintă atins pentru ${product.name}: ${priceData.currentPrice} RON`);
            // Aici s-ar putea trimite o notificare email/SMS
          }
          
          if (priceData.decreased) {
            console.log(`📉 Preț scăzut pentru ${product.name}: ${product.current_price} -> ${priceData.currentPrice} RON`);
          } else {
            console.log(`📈 Preț crescut pentru ${product.name}: ${product.current_price} -> ${priceData.currentPrice} RON`);
          }
        }
      } catch (error) {
        console.error(`Error checking price for ${product.name}:`, error.message);
      }
    }
    
    console.log('Scheduled price check completed');
  } catch (error) {
    console.error('Error in scheduled task:', error);
  }
});

// Task pentru actualizare oferte cashback (zilnic)
cron.schedule('0 2 * * *', async () => {
  console.log('Updating cashback offers...');
  
  try {
    const products = db.getAllProducts();
    
    for (const product of products) {
      const offers = await cashbackService.getCashbackOffers(product.url);
      
      for (const offer of offers) {
        db.saveCashbackOffer(
          product.url,
          offer.provider,
          offer.rate,
          offer.description,
          offer.affiliateLink
        );
      }
    }
    
    console.log('Cashback offers updated');
  } catch (error) {
    console.error('Error updating cashback offers:', error);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Eroare internă a serverului'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint negăsit'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════╗
║     Price Tracker & Cashback Backend          ║
╠═══════════════════════════════════════════════╣
║  Server running on port ${PORT}                ║
║  Database: ${DB_PATH.padEnd(30)}║
║  Environment: ${process.env.NODE_ENV || 'development'.padEnd(23)}║
╚═══════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down gracefully...');
  db.close();
  process.exit(0);
});

module.exports = app;
