const crypto = require('crypto');

class AuthMiddleware {
  constructor(db) {
    this.db = db;
  }

  // Verify Shopify OAuth callback
  verifyCallback(query) {
    const { hmac, timestamp, shop, code, state } = query;
    
    if (!hmac || !timestamp) {
      return false;
    }

    const secret = process.env.SHOPIFY_API_SECRET;
    
    // Build the message to verify
    const sortedQuery = Object.keys(query)
      .filter(key => key !== 'hmac' && key !== 'signature')
      .sort()
      .map(key => `${key}=${query[key]}`)
      .join('&');

    const generatedHmac = crypto
      .createHmac('sha256', secret)
      .update(sortedQuery)
      .digest('hex');

    return generatedHmac === hmac;
  }

  // Check if shop is authenticated
  checkAuth(req, res, next) {
    const shop = req.query.shop || req.body.shop || req.session.shop;
    
    if (!shop) {
      return res.redirect(`/auth?shop=${shop || ''}`);
    }

    const shopRecord = this.db.getShopByDomain(shop);
    
    if (!shopRecord || !shopRecord.access_token) {
      return res.redirect(`/auth?shop=${shop}`);
    }

    req.shop = shopRecord;
    next();
  }

  // Ensure shop is in session
  ensureSession(req, res, next) {
    if (req.session && req.session.shop) {
      req.shop = this.db.getShopByDomain(req.session.shop);
    }
    next();
  }
}

module.exports = AuthMiddleware;
