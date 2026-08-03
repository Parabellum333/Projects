const express = require('express');
const router = express.Router();

/**
 * Inițiază procesul de OAuth Shopify
 */
router.get('/', async (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.render('login', { error: null });
  }
  
  // Validare format shop domain
  const shopRegex = /^([a-zA-Z0-9\-]+)\.myshopify\.com$/;
  if (!shopRegex.test(shop)) {
    return res.render('login', { error: 'Invalid shop domain. Please use format: your-store.myshopify.com' });
  }
  
  try {
    // Redirect către pagina de autorizare Shopify
    const authUrl = `https://${shop}/admin/oauth/authorize?client_id=${process.env.SHOPIFY_API_KEY}&scope=${encodeURIComponent(process.env.SHOPIFY_SCOPES)}&redirect_uri=${encodeURIComponent(`${process.env.APP_URL}/auth/callback`)}`;
    res.redirect(authUrl);
  } catch (error) {
    console.error('Error generating auth URL:', error);
    res.render('login', { error: 'Error starting authentication. Please try again.' });
  }
});

/**
 * Callback pentru OAuth Shopify
 */
router.get('/callback', async (req, res) => {
  const { shop, code, hmac } = req.query;
  
  if (!shop || !code) {
    return res.status(400).send('Missing required parameters');
  }
  
  try {
    // Verifică HMAC pentru securitate
    const message = Object.keys(req.query)
      .sort()
      .map(key => `${key}=${req.query[key]}`)
      .join('&');
    
    const generatedHash = require('crypto')
      .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
      .update(message)
      .digest('hex');
    
    if (generatedHash !== hmac) {
      return res.status(401).send('Invalid callback request');
    }
    
    // Schimbă codul pentru access token
    const tokenResponse = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code
      })
    });
    
    const tokenData = await tokenResponse.json();
    
    if (!tokenData.access_token) {
      throw new Error('Failed to get access token');
    }
    
    // Salvează shop-ul în baza de date
    const db = require('../models/database');
    
    const existingShop = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (existingShop) {
      // Update existing shop
      db.prepare(`
        UPDATE shops 
        SET access_token = ?, scope = ?, updated_at = CURRENT_TIMESTAMP
        WHERE shop_domain = ?
      `).run(tokenData.access_token, tokenData.scope || '', shop);
    } else {
      // Insert new shop
      db.prepare(`
        INSERT INTO shops (shop_domain, shop_name, access_token, scope)
        VALUES (?, ?, ?, ?)
      `).run(shop, shop.replace('.myshopify.com', ''), tokenData.access_token, tokenData.scope || '');
      
      // Initialize default settings for this shop
      const newShop = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
      db.prepare(`
        INSERT INTO shop_settings (shop_id)
        VALUES (?)
      `).run(newShop.id);
    }
    
    // Configurează webhook-uri pentru shop
    await setupWebhooks(shop, tokenData.access_token);
    
    // Setează sesiunea și redirect către dashboard
    req.session.shop = shop;
    req.session.accessToken = tokenData.access_token;
    
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send(`Authentication error: ${error.message}`);
  }
});

/**
 * Configurare webhook-uri Shopify
 */
async function setupWebhooks(shop, accessToken) {
  const topic = 'orders/fulfilled';
  const address = `${process.env.APP_URL}/webhook/orders/fulfilled`;
  
  try {
    const response = await fetch(`https://${shop}/admin/api/2023-10/webhooks.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        webhook: {
          topic,
          address,
          format: 'json'
        }
      })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      console.log(`Webhook ${topic} registered for ${shop}`);
    } else {
      console.error(`Failed to register webhook for ${shop}:`, data);
    }
  } catch (error) {
    console.error(`Error setting up webhook for ${shop}:`, error);
  }
}

/**
 * Logout
 */
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/auth');
  });
});

module.exports = router;
