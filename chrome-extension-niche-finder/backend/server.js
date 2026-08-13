require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const DatabaseService = require('./database');
const ChromeWebStoreScraper = require('./scraper');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || './database.sqlite';

// Middleware
app.use(cors());
app.use(express.json());

// Inițializare servicii
const db = new DatabaseService(path.resolve(__dirname, DB_PATH));
const scraper = new ChromeWebStoreScraper({
  requestDelay: parseInt(process.env.REQUEST_DELAY_MS) || 1000,
  maxConcurrent: parseInt(process.env.MAX_CONCURRENT_REQUESTS) || 5
});

// Categorii de scanat
const CATEGORIES = [
  '7-web-development-extensions',
  '11-web-apps',
  '12-productivity',
  '13-social-communication',
  '14-photos',
  '15-fun',
  '16-bookmarks',
  '17-blogging',
  '18-shopping',
  '19-sports-games',
  '20-news-weather',
  '21-entertainment',
  '22-accessibility',
  '23-education',
  '24-financial-services'
];

// Ruta pentru health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Ruta principală API
app.get('/api', (req, res) => {
  res.json({
    name: 'Chrome Extension Niche Finder API',
    version: '1.0.0',
    endpoints: {
      'GET /api/dashboard': 'Obține datele pentru dashboard',
      'POST /api/extensions': 'Salvează extensii în baza de date',
      'GET /api/extensions/expired': 'Obține extensiile expirate',
      'GET /api/extensions/top': 'Obține top extensii',
      'GET /api/stats': 'Obține statistici',
      'POST /api/scan': 'Inițiază o scanare nouă',
      'GET /api/scans': 'Obține istoricul scanărilor',
      'GET /api/export/csv': 'Exportă datele în CSV'
    }
  });
});

// Obține date pentru dashboard
app.get('/api/dashboard', (req, res) => {
  try {
    const monthsThreshold = parseInt(process.env.INACTIVE_MONTHS_THRESHOLD) || 24;
    const expiredExtensions = db.getExpiredExtensions(monthsThreshold);
    const stats = db.getStats();
    const categories = db.getExtensionsByCategory();

    res.json({
      success: true,
      extensions: expiredExtensions.map(ext => ({
        ...ext,
        estimatedRevenue: calculateRevenue(ext.users)
      })),
      stats: {
        totalExtensions: stats.totalExtensions || 0,
        totalUsers: stats.totalUsers || 0,
        avgRating: stats.avgRating ? stats.avgRating.toFixed(2) : 0,
        totalEstimatedRevenue: stats.totalEstimatedRevenue || 0
      },
      categories
    });
  } catch (error) {
    console.error('Eroare la obținerea dashboard:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Salvează extensii
app.post('/api/extensions', (req, res) => {
  try {
    const { extensions } = req.body;

    if (!extensions || !Array.isArray(extensions)) {
      return res.status(400).json({ success: false, error: 'Date invalide' });
    }

    // Calculează venitul estimat pentru fiecare extensie
    const processedExtensions = extensions.map(ext => ({
      ...ext,
      estimatedRevenue: ext.estimatedRevenue || calculateRevenue(ext.users)
    }));

    db.saveExtensions(processedExtensions);

    res.json({
      success: true,
      message: `${processedExtensions.length} extensii salvate`,
      count: processedExtensions.length
    });
  } catch (error) {
    console.error('Eroare la salvarea extensiilor:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obține extensii expirate
app.get('/api/extensions/expired', (req, res) => {
  try {
    const monthsThreshold = parseInt(req.query.months) || 24;
    const extensions = db.getExpiredExtensions(monthsThreshold);

    res.json({
      success: true,
      count: extensions.length,
      extensions: extensions.map(ext => ({
        ...ext,
        estimatedRevenue: calculateRevenue(ext.users)
      }))
    });
  } catch (error) {
    console.error('Eroare la obținerea extensiilor expirate:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obține top extensii
app.get('/api/extensions/top', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const extensions = db.getTopExtensions(limit);

    res.json({
      success: true,
      count: extensions.length,
      extensions: extensions.map(ext => ({
        ...ext,
        estimatedRevenue: calculateRevenue(ext.users)
      }))
    });
  } catch (error) {
    console.error('Eroare la obținerea top extensii:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obține statistici
app.get('/api/stats', (req, res) => {
  try {
    const stats = db.getStats();
    const categories = db.getExtensionsByCategory();

    res.json({
      success: true,
      stats: {
        totalExtensions: stats.totalExtensions || 0,
        totalUsers: stats.totalUsers || 0,
        avgRating: stats.avgRating ? stats.avgRating.toFixed(2) : 0,
        totalEstimatedRevenue: stats.totalEstimatedRevenue || 0,
        maxRevenue: stats.maxRevenue || 0,
        minRevenue: stats.minRevenue || 0
      },
      categories
    });
  } catch (error) {
    console.error('Eroare la obținerea statisticilor:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Inițiază o scanare nouă
app.post('/api/scan', async (req, res) => {
  try {
    const scanId = db.startScan();
    console.log(`Scanare inițiată cu ID: ${scanId}`);

    // Rulează scanarea în background
    (async () => {
      try {
        const extensions = await scraper.scanCategories(CATEGORIES);
        
        // Procesează și salvează extensiile
        const processedExtensions = extensions.map(ext => ({
          ...ext,
          estimatedRevenue: calculateRevenue(ext.users)
        })).filter(ext => ext.users >= (parseInt(process.env.MIN_USERS_THRESHOLD) || 1000));

        db.saveExtensions(processedExtensions);
        db.endScan(scanId, processedExtensions.length);

        console.log(`Scanare completă: ${processedExtensions.length} extensii găsite`);
      } catch (error) {
        console.error('Eroare la scanare:', error);
        db.endScan(scanId, 0);
      }
    })();

    res.json({
      success: true,
      message: 'Scanare inițiată în background',
      scanId
    });
  } catch (error) {
    console.error('Eroare la inițierea scanării:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obține istoricul scanărilor
app.get('/api/scans', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const scans = db.getScanHistory(limit);

    res.json({
      success: true,
      count: scans.length,
      scans
    });
  } catch (error) {
    console.error('Eroare la obținerea istoricului:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export CSV
app.get('/api/export/csv', (req, res) => {
  try {
    const extensions = db.getExpiredExtensions(24);
    
    const headers = ['ID', 'Name', 'Users', 'Last Updated', 'Category', 'Rating', 'Estimated Revenue ($)'];
    const rows = extensions.map(ext => [
      ext.id,
      `"${ext.name}"`,
      ext.users,
      ext.lastUpdated,
      ext.category,
      ext.rating,
      calculateRevenue(ext.users)
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=niche_extensions.csv');
    res.send(csvContent);
  } catch (error) {
    console.error('Eroare la export CSV:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Funcție pentru calculul venitului estimat
function calculateRevenue(users) {
  const revenuePerUser = parseFloat(process.env.REVENUE_PER_USER) || 0.05;
  return Math.round(users * revenuePerUser * 100) / 100;
}

// Pornire server
app.listen(PORT, () => {
  console.log(`🚀 Server backend pornit pe http://localhost:${PORT}`);
  console.log(`📊 Baza de date: ${DB_PATH}`);
  console.log(`🔍 Categorii disponibile: ${CATEGORIES.length}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nÎnchidere server...');
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nÎnchidere server...');
  db.close();
  process.exit(0);
});
