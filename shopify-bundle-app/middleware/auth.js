const shopify = require('../config/shopify');

module.exports = function verifyShopifyAuth(req, res, next) {
  const shopDomain = req.query.shop || (req.session && req.session.shop);
  
  if (!shopDomain) {
    return res.redirect(`/auth?shop=${encodeURIComponent(shopDomain || '')}`);
  }

  // Validate shop domain format
  if (!shopify.utils.validateShopDomain(shopDomain)) {
    return res.status(400).send('Invalid shop domain');
  }

  next();
};
