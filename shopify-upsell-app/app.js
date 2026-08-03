/**
 * Fișier principal al aplicației Shopify Upsell
 * Configurează serverul Express și rutele principale
 */

require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const session = require('express-session');

// Importăm rutele
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const thankYouRoutes = require('./routes/thank-you');
const apiRoutes = require('./routes/api');

// Importăm middleware-ul de verificare Shopify
const verifyShopify = require('./middleware/verify-shopify');

const app = express();
const PORT = process.env.PORT || 3000;

// Configurare view engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware pentru parsing JSON și URL-encoded
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware pentru cookies și sesiuni
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'default_secret',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Setează true în producție cu HTTPS
}));

// Servim fișiere statice din folderul public
app.use('/public', express.static(path.join(__dirname, 'public')));

// Rute principale
app.use('/auth', authRoutes);
app.use('/admin', verifyShopify, adminRoutes);
app.use('/thank-you', thankYouRoutes);
app.use('/api', verifyShopify, apiRoutes);

// Ruta principală - redirecționează către login sau admin
app.get('/', (req, res) => {
  if (req.session.shopifyAccessToken) {
    return res.redirect('/admin');
  }
  res.redirect('/auth/login');
});

// Ruta de instalare pentru Shopify
app.get('/install', (req, res) => {
  const shop = req.query.shop;
  if (!shop) {
    return res.status(400).send('Parametrul shop este necesar');
  }
  
  // Redirecționăm către OAuth Shopify
  const scopes = process.env.SHOPIFY_SCOPES || 'read_products,write_orders';
  const redirectUri = `${process.env.APP_URL}/auth/callback`;
  const clientId = process.env.SHOPIFY_API_KEY;
  
  const oauthUrl = `https://${shop}/admin/oauth/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${encodeURIComponent(redirectUri)}`;
  
  res.redirect(oauthUrl);
});

// Handler global pentru erori
app.use((err, req, res, next) => {
  console.error('Eroare:', err.message);
  res.status(err.status || 500).json({
    error: {
      message: err.message
    }
  });
});

// Pornim serverul
app.listen(PORT, () => {
  console.log(`🚀 Serverul rulează pe http://localhost:${PORT}`);
  console.log(`📦 Aplicația Shopify Upsell este gata de utilizare`);
});

module.exports = app;
