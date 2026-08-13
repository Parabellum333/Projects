// Server principal Express
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const BookmarkService = require('./services/bookmarkService');
const bookmarksRoutes = require('./routes/bookmarks');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db', 'bookmarks.db');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Inițializare serviciu bookmark-uri
const bookmarkService = new BookmarkService(DB_PATH);

// Rute API
app.use('/api/bookmarks', bookmarksRoutes(bookmarkService));

// Ruta de health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'Bookmark Organizer Backend'
  });
});

// Ruta principală
app.get('/', (req, res) => {
  res.json({
    name: 'Bookmark Organizer Pro Backend',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      bookmarks: {
        sync: 'POST /api/bookmarks/sync',
        get: 'GET /api/bookmarks/:userId',
        search: 'GET /api/bookmarks/:userId/search?q=query',
        tags: {
          add: 'POST /api/bookmarks/tags',
          remove: 'DELETE /api/bookmarks/tags',
          list: 'GET /api/bookmarks/:userId/tags'
        },
        smartFolders: {
          create: 'POST /api/bookmarks/smart-folders',
          list: 'GET /api/bookmarks/:userId/smart-folders'
        },
        stats: 'GET /api/bookmarks/:userId/stats'
      }
    }
  });
});

// Handler pentru erori
app.use((err, req, res, next) => {
  console.error('Eroare server:', err);
  res.status(500).json({
    error: 'Eroare internă a serverului',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Handler pentru rute necunoscute
app.use((req, res) => {
  res.status(404).json({ error: 'Rută negăsită' });
});

// Pornire server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║     Bookmark Organizer Pro - Backend Server       ║
╠═══════════════════════════════════════════════════╣
║  Serverul rulează pe: http://localhost:${PORT}      ║
║  Baza de date: ${DB_PATH.padEnd(35)}║
║  Mediu: ${process.env.NODE_ENV || 'development}'.padEnd(41)}║
╚═══════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nSe închide serverul...');
  bookmarkService.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nSe închide serverul...');
  bookmarkService.close();
  process.exit(0);
});

module.exports = app;
