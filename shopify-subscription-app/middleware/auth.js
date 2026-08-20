const session = require('express-session');

const authMiddleware = (req, res, next) => {
  if (req.session && req.session.shopify) {
    return next();
  }
  
  // Redirect to login if not authenticated
  return res.redirect('/auth/login');
};

const ensureShopSession = async (req, res, next) => {
  if (!req.session.shopify || !req.session.shopify.shop) {
    return res.status(401).json({ error: 'Unauthorized - No shop session' });
  }
  
  const ShopModel = require('../models/Shop');
  const shop = await ShopModel.findByDomain(req.session.shopify.shop);
  
  if (!shop || !shop.is_active) {
    return res.status(403).json({ error: 'Shop not authorized or inactive' });
  }
  
  req.shop = shop;
  next();
};

module.exports = {
  authMiddleware,
  ensureShopSession,
};
