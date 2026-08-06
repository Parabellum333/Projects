require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');

const db = require('../database/init');
const pagesRouter = require('./routes/pages');
const videosRouter = require('./routes/videos');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Setări EJS pentru views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/', pagesRouter);
app.use('/api/videos', videosRouter);

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', { 
    title: 'Pagina nu a fost găsită',
    message: 'Pagina solicitată nu există.'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: 'Eroare',
    message: 'A apărut o eroare neașteptată.'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Serverul rulează pe http://localhost:${PORT}`);
  console.log(`📁 Director uploads: ${path.join(__dirname, 'uploads')}`);
  console.log(`💾 Baza de date: ${process.env.DATABASE_PATH || './database/tiktok_shop.db'}`);
});

module.exports = app;
