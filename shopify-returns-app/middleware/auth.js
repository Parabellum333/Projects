const shopify = require('../config/shopify');

module.exports = async (req, res, next) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.status(400).send('No shop provided');
  }

  try {
    // Check if we already have a session for this shop
    const session = await shopify.session.getCurrentId({
      isOnline: false,
      rawRequest: req,
      rawResponse: res,
    });

    if (session) {
      req.shopifySession = session;
      return next();
    }

    // Redirect to OAuth if no session
    const authUrl = await shopify.auth.begin({
      shop,
      callbackPath: '/auth/callback',
      isOnline: false,
      rawRequest: req,
      rawResponse: res,
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).send('Authentication error');
  }
};
