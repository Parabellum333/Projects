/**
 * Middleware pentru verificarea autentificării Shopify
 * Verifică dacă magazinul este autentificat și are token de acces
 */

const crypto = require('crypto');
const axios = require('axios');

/**
 * Verifică semnătura HMAC din request-ul Shopify
 */
function verifyHMAC(request, secret) {
  const hmacHeader = request.get('X-Shopify-Hmac-SHA256');
  if (!hmacHeader) {
    return false;
  }

  const body = JSON.stringify(request.body);
  const generatedHash = crypto
    .createHmac('sha256', secret)
    .update(body, 'utf8')
    .digest('base64');

  return crypto.timingSafeEqual(
    Buffer.from(hmacHeader),
    Buffer.from(generatedHash)
  );
}

/**
 * Middleware principal pentru verificarea sesiunii Shopify
 */
function verifyShopify(req, res, next) {
  // Verificăm dacă există token de acces în sesiune
  if (req.session && req.session.shopifyAccessToken) {
    req.shopify = {
      accessToken: req.session.shopifyAccessToken,
      shop: req.session.shopifyShop
    };
    return next();
  }

  // Dacă nu e autentificat, redirecționăm către login
  return res.redirect('/auth/login');
}

/**
 * Middleware pentru webhook-uri Shopify
 */
function verifyWebhook(secret) {
  return (req, res, next) => {
    if (!verifyHMAC(req, secret)) {
      return res.status(401).send('HMAC verification failed');
    }
    next();
  };
}

module.exports = verifyShopify;
module.exports.verifyHMAC = verifyHMAC;
module.exports.verifyWebhook = verifyWebhook;
