require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const db = require('./database/init');

const indexRoutes = require('./routes/index');
const documentsRoutes = require('./routes/documents');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  store: new SQLiteStore({ 
    db: 'sessions.db',
    dir: './database'
  }),
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Make session available in all views
app.use((req, res, next) => {
  res.locals.session = req.session;
  next();
});

// Routes
app.use('/', indexRoutes);
app.use('/documents', documentsRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).render('pages/upload', {
      error: 'Fișierul este prea mare. Dimensiunea maximă este 10MB.',
      success: null
    });
  }
  
  if (err.message === 'Doar fișierele PDF sunt acceptate') {
    return res.status(400).render('pages/upload', {
      error: 'Doar fișierele PDF sunt acceptate.',
      success: null
    });
  }
  
  res.status(err.status || 500).render('pages/error', {
    message: err.message || 'A apărut o eroare neașteptată'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('pages/error', {
    message: 'Pagina nu a fost găsită'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Serverul rulează pe http://localhost:${PORT}`);
  console.log(`📊 Mediul: ${process.env.NODE_ENV || 'development'}`);
  console.log(`💾 Baza de date: ${process.env.DATABASE_PATH || './database/legal_docs.db'}`);
});

module.exports = app;
