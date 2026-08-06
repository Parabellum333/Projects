require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const cron = require('node-cron');

// Așteaptă inițializarea bazei de date
const db = require('./config/database');

// Funcție pentru a verifica dacă baza de date este gata
function waitForDatabase(callback, retries = 10) {
  db.get("SELECT name FROM sqlite_master WHERE type='table' LIMIT 1", (err) => {
    if (err && err.code === 'SQLITE_ERROR') {
      if (retries > 0) {
        console.log(`Aștept inițializarea bazei de date... (${retries} încercări rămase)`);
        setTimeout(() => waitForDatabase(callback, retries - 1), 500);
      } else {
        console.error('Eroare: Baza de date nu a putut fi inițializată.');
        process.exit(1);
      }
    } else {
      console.log('Baza de date este gata!');
      callback();
    }
  });
}

const pagesRoutes = require('./routes/pages');
const dashboardRoutes = require('./routes/dashboard');
const alertsRoutes = require('./routes/alerts');
const historyRoutes = require('./routes/history');
const trendService = require('./services/trend-service');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Setări EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../frontend/views'));

// Static files
app.use(express.static(path.join(__dirname, '../frontend/public')));

// Rute
app.use('/', pagesRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/alerts', alertsRoutes);
app.use('/history', historyRoutes);

// Task programat pentru sincronizare automată (la fiecare oră)
cron.schedule('0 * * * *', async () => {
  console.log('🔄 Sincronizare automată a trend-urilor...');
  try {
    await trendService.syncTrends('US');
    await trendService.syncTrends('GB');
    await trendService.syncTrends('RO');
    
    // Verifică și trimite alerte
    const alertsSent = await trendService.checkAndSendAlerts();
    console.log(`✅ Sincronizare completă. ${alertsSent} alerte trimise.`);
  } catch (error) {
    console.error('❌ Eroare la sincronizarea automată:', error.message);
  }
});

// Task programat pentru verificare alerte (la fiecare 15 minute)
cron.schedule('*/15 * * * *', async () => {
  console.log('🔔 Verificare alerte...');
  try {
    const alertsSent = await trendService.checkAndSendAlerts();
    if (alertsSent > 0) {
      console.log(`✅ ${alertsSent} alerte trimise.`);
    }
  } catch (error) {
    console.error('❌ Eroare la verificarea alertelor:', error.message);
  }
});

// Handler pentru rute inexistent
app.use((req, res) => {
  res.status(404).render('error', {
    message: 'Pagina nu a fost găsită',
    error: '404 - Not Found'
  });
});

// Error handler global
app.use((err, req, res, next) => {
  console.error('Eroare globală:', err.stack);
  res.status(500).render('error', {
    message: 'A apărut o eroare',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Eroare internă'
  });
});

// Inițializare aplicație
waitForDatabase(() => {
  app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎵 TikTok Trend Monitor                                 ║
║   Serverul rulează pe http://localhost:${PORT}            ║
║                                                           ║
║   Funcționalități:                                        ║
║   ✓ Dashboard cu trend-uri în timp real                   ║
║   ✓ Monitorizare sunete, hashtag-uri, efecte              ║
║   ✓ Alertă prin email când un trend devine viral          ║
║   ✓ Istoric și analiză trend-uri                          ║
║   ✓ Filtre după categorie și țară                         ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
  });
});

module.exports = app;
