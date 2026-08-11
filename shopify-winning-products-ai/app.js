const express = require('express');
const session = require('express-session');
const path = require('path');
const cron = require('node-cron');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const watchlistRoutes = require('./routes/watchlist');
const dashboardRoutes = require('./routes/dashboard');

// Import services
const productScraper = require('./services/productScraper');
const aiAnalyzer = require('./services/aiAnalyzer');
const emailService = require('./services/emailService');
const db = require('./config/database');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Set EJS as view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Routes
app.use(authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Home page
app.get('/', (req, res) => {
  res.redirect('/dashboard');
});

// Dashboard page
app.get('/dashboard', async (req, res) => {
  try {
    const shop = req.query.shop;
    
    let watchlistCount = 0;
    if (shop) {
      const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
      if (shopInfo) {
        watchlistCount = db.prepare('SELECT COUNT(*) as count FROM watchlist WHERE shop_id = ?').get(shopInfo.id).count;
      }
    }
    
    res.render('dashboard', {
      title: 'Dashboard',
      activePage: 'dashboard',
      shop: shop || null,
      watchlistCount
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).send('Error loading dashboard');
  }
});

// Products page
app.get('/products', async (req, res) => {
  try {
    const shop = req.query.shop;
    
    let watchlistCount = 0;
    if (shop) {
      const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
      if (shopInfo) {
        watchlistCount = db.prepare('SELECT COUNT(*) as count FROM watchlist WHERE shop_id = ?').get(shopInfo.id).count;
      }
    }
    
    res.render('products', {
      title: 'Toate Produsele',
      activePage: 'products',
      shop: shop || null,
      watchlistCount
    });
  } catch (error) {
    console.error('Products page error:', error);
    res.status(500).send('Error loading products page');
  }
});

// Watchlist page
app.get('/watchlist', async (req, res) => {
  try {
    const shop = req.query.shop;
    
    if (!shop) {
      return res.redirect('/?error=Shop parameter required');
    }
    
    const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopInfo) {
      return res.redirect('/auth/shopify/install?shop=' + shop);
    }
    
    const watchlistCount = db.prepare('SELECT COUNT(*) as count FROM watchlist WHERE shop_id = ?').get(shopInfo.id).count;
    
    res.render('watchlist', {
      title: 'Watchlist-ul Meu',
      activePage: 'watchlist',
      shop: shop,
      watchlistCount
    });
  } catch (error) {
    console.error('Watchlist page error:', error);
    res.status(500).send('Error loading watchlist page');
  }
});

// Trending page
app.get('/trending', async (req, res) => {
  try {
    const shop = req.query.shop;
    
    let watchlistCount = 0;
    if (shop) {
      const shopInfo = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
      if (shopInfo) {
        watchlistCount = db.prepare('SELECT COUNT(*) as count FROM watchlist WHERE shop_id = ?').get(shopInfo.id).count;
      }
    }
    
    res.render('trending', {
      title: 'Produse Trending',
      activePage: 'trending',
      shop: shop || null,
      watchlistCount
    });
  } catch (error) {
    console.error('Trending page error:', error);
    res.status(500).send('Error loading trending page');
  }
});

// Cron job: Update daily top products every day at 8 AM
cron.schedule('0 8 * * *', async () => {
  console.log('Running daily top products update...');
  try {
    await dashboardRoutes.handleDailyUpdate();
    console.log('Daily top products update completed');
  } catch (error) {
    console.error('Daily update error:', error);
  }
});

// Cron job: Check for new trending products every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log('Checking for new trending products...');
  try {
    const newProducts = await productScraper.scrapeAllSources();
    
    if (newProducts.length > 0) {
      // Analyze new products
      const analyzedProducts = await Promise.all(
        newProducts.map(async (product) => {
          const analysis = await aiAnalyzer.analyzeProduct(product);
          return { ...product, ...analysis };
        })
      );
      
      // Send notifications for highly trending products
      const shops = db.prepare('SELECT * FROM shops').all();
      const trendingProducts = analyzedProducts.filter(p => p.trending_score > 80);
      
      for (const product of trendingProducts.slice(0, 3)) {
        for (const shop of shops) {
          await emailService.sendTrendingNotification(shop, product);
        }
      }
    }
    
    console.log('Trending check completed');
  } catch (error) {
    console.error('Trending check error:', error);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404', {
    title: 'Pagina nu a fost găsită'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Winning Products AI server running on port ${PORT}`);
  console.log(`📊 Dashboard available at http://localhost:${PORT}/dashboard`);
});

module.exports = app;
