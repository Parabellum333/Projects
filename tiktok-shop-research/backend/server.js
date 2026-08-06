const express = require('express');
const path = require('path');
const config = require('./config');
const session = require('express-session');
const cors = require('cors');

// Import routes
const pagesRouter = require('./routes/pages');
const productsRouter = require('./routes/products');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
  secret: config.session.secret,
  resave: false,
  saveUninitialized: true,
  cookie: { secure: config.server.env === 'production' }
}));

// Set EJS as view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../frontend/views'));

// Static files
app.use(express.static(path.join(__dirname, '../frontend/public')));

// Routes
app.use('/', pagesRouter);
app.use('/api/products', productsRouter);

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', { 
    title: 'Page Not Found',
    message: 'The page you are looking for does not exist.',
    error: { status: 404 }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', { 
    title: 'Server Error',
    message: 'Something went wrong!',
    error: err
  });
});

// Start server
const PORT = config.server.port;
app.listen(PORT, () => {
  console.log(`TikTok Shop Research Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${config.server.env}`);
});

module.exports = app;
