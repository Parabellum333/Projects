/**
 * Rute pentru autentificarea OAuth cu Shopify
 */

const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const router = express.Router();

const db = require('../models/database');

/**
 * Ruta de login - inițiază procesul OAuth
 */
router.get('/login', (req, res) => {
  res.render('login', { 
    title: 'Autentificare Shopify',
    error: null 
  });
});

/**
 * Procesează formularul de login cu shop-ul
 */
router.post('/login', (req, res) => {
  const { shop } = req.body;
  
  if (!shop) {
    return res.render('login', { 
      title: 'Autentificare Shopify',
      error: 'Te rugăm să introduci numele magazinului tău Shopify' 
    });
  }

  // Curățăm numele shop-ului (eliminăm .myshopify.com dacă există)
  const cleanShop = shop.replace('.myshopify.com', '').trim();
  
  // Construim URL-ul pentru autorizare OAuth
  const scopes = process.env.SHOPIFY_SCOPES || 'read_products,write_orders,read_orders';
  const redirectUri = `${process.env.APP_URL}/auth/callback`;
  const clientId = process.env.SHOPIFY_API_KEY;
  
  const oauthUrl = `https://${cleanShop}.myshopify.com/admin/oauth/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${encodeURIComponent(redirectUri)}`;
  
  res.redirect(oauthUrl);
});

/**
 * Callback OAuth - primește token-ul de acces de la Shopify
 */
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, hmac } = req.query;
    
    if (!shop || !code) {
      return res.status(400).send('Parametrii shop și code sunt necesari');
    }

    // Verificăm HMAC pentru securitate
    const secret = process.env.SHOPIFY_API_SECRET;
    const message = Object.keys(req.query)
      .sort()
      .map(key => `${key}=${Array.isArray(req.query[key]) ? req.query[key].join(',') : req.query[key]}`)
      .join('&');
    
    const generatedHmac = crypto
      .createHmac('sha256', secret)
      .update(message)
      .digest('base64');

    if (generatedHmac !== hmac) {
      console.error('HMAC verification failed');
      return res.status(401).send('Verificare HMAC eșuată');
    }

    // Schimbăm codul authorization pentru access token
    const tokenResponse = await axios.post(
      `https://${shop}/admin/oauth/access_token`,
      {
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code: code
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );

    const accessToken = tokenResponse.data.access_token;

    // Salvăm token-ul în sesiune
    req.session.shopifyAccessToken = accessToken;
    req.session.shopifyShop = shop;

    // Salvăm informațiile magazinului în baza de date
    db.saveShop({
      shop: shop,
      accessToken: accessToken,
      installedAt: new Date().toISOString()
    });

    // Redirecționăm către dashboard-ul admin
    res.redirect('/admin');

  } catch (error) {
    console.error('Eroare OAuth:', error.response?.data || error.message);
    res.status(500).send('Eroare la autentificare: ' + (error.response?.data?.errors || error.message));
  }
});

/**
 * Logout - șterge sesiunea
 */
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Eroare la logout:', err);
    }
    res.redirect('/auth/login');
  });
});

module.exports = router;
