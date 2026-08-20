const crypto = require('crypto');

/**
 * Verifica semnătatura HMAC a request-urilor Shopify
 */
function verifyShopifyHMAC(req, res, next) {
  const hmacHeader = req.get('X-Shopify-Hmac-SHA256');
  const body = req.body;
  
  if (!hmacHeader) {
    return res.status(401).json({ error: 'HMAC header missing' });
  }
  
  const secret = process.env.SHOPIFY_API_SECRET;
  const message = JSON.stringify(body);
  const generatedHash = crypto
    .createHmac('sha256', secret)
    .update(message, 'utf8')
    .digest('base64');
  
  if (generatedHash !== hmacHeader) {
    return res.status(401).json({ error: 'HMAC verification failed' });
  }
  
  next();
}

/**
 * Verifică dacă shop-ul este instalat și are token valid
 */
function isShopInstalled(shopDomain) {
  const db = require('../models/database');
  const shop = db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(shopDomain);
  return !!shop;
}

/**
 * Obține token-ul de acces pentru un shop
 */
function getShopAccessToken(shopDomain) {
  const db = require('../models/database');
  const shop = db.prepare('SELECT access_token FROM shops WHERE shop_domain = ?').get(shopDomain);
  return shop ? shop.access_token : null;
}

/**
 * Middleware pentru verificarea sesiunii admin
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.shop) {
    return next();
  }
  
  const shop = req.query.shop || req.params.shop;
  if (shop) {
    return res.redirect(`/auth?shop=${shop}`);
  }
  
  res.redirect('/auth');
}

module.exports = {
  verifyShopifyHMAC,
  isShopInstalled,
  getShopAccessToken,
  requireAuth
};
