const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
require('dotenv').config();

const db = require('./models/database');
const indexRoutes = require('./routes/index');
const exportRoutes = require('./routes/export');
const scheduler = require('./services/scheduler');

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
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Flash messages
app.use(flash());

// Global variables for templates
app.use((req, res, next) => {
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    res.locals.user = req.session.user || null;
    next();
});

// Routes
app.use('/', indexRoutes);
app.use('/export', exportRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).render('error', {
        title: 'Pagină negăsită',
        message: 'Pagina pe care o căutați nu există.',
        error: { status: 404 }
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).render('error', {
        title: 'Eroare',
        message: err.message || 'A apărut o eroare neașteptată',
        error: process.env.NODE_ENV === 'development' ? err : { status: err.status || 500 }
    });
});

// Initialize scheduled jobs
scheduler.init();

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Instagram Follower Tracker este activ pe portul ${PORT}`);
    console.log(`📊 Accesează http://localhost:${PORT} pentru a vizualiza dashboard-ul`);
    console.log(`📅 Sincronizare zilnică programată la ora 9:00 AM`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    scheduler.stop();
    db.close();
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    scheduler.stop();
    db.close();
    process.exit(0);
});

module.exports = app;
