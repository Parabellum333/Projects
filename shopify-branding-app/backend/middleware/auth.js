const { shopifyApi } = require('@shopify/shopify-api');
const { restResources } = require('@shopify/shopify-api/rest/admin/2023-10');

// Initialize Shopify API
const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY || '',
  apiSecretKey: process.env.SHOPIFY_API_SECRET || '',
  scopes: (process.env.SHOPIFY_SCOPES || 'read_orders,write_orders,read_products').split(','),
  hostName: process.env.APP_URL ? new URL(process.env.APP_URL).host : 'localhost:3000',
  apiVersion: '2023-10',
  isEmbeddedApp: false,
  restResources,
});

/**
 * Shopify OAuth authentication middleware
 */
function shopifyAuth(req, res, next) {
  // Make shopify available in request
  req.shopify = shopify;
  
  // Check if user is authenticated
  if (req.session.shopifyAccessToken) {
    req.authenticated = true;
    req.shopifySession = {
      shop: req.session.shop,
      accessToken: req.session.shopifyAccessToken
    };
  } else {
    req.authenticated = false;
  }
  
  next();
}

/**
 * Begin OAuth flow
 */
async function beginAuth(req, res) {
  const { shop, host } = req.query;
  
  if (!shop) {
    return res.status(400).send('Shop parameter is required');
  }

  try {
    const authUrl = await shopify.auth.begin({
      shop,
      callbackPath: '/auth/callback',
      isOnline: false,
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error('Error starting OAuth:', error);
    res.status(500).send('Error starting authentication');
  }
}

/**
 * OAuth callback handler
 */
async function handleCallback(req, res) {
  try {
    const callbackResponse = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res,
    });

    const { session } = callbackResponse;
    
    if (session && session.accessToken) {
      req.session.shop = session.shop;
      req.session.shopifyAccessToken = session.accessToken;
      req.session.shopifyUserId = session.userId;
      
      // Redirect to dashboard
      res.redirect('/admin/dashboard');
    } else {
      throw new Error('No session or access token received');
    }
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Authentication failed: ' + error.message);
  }
}

/**
 * Logout handler
 */
function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).send('Logout failed');
    }
    res.redirect('/');
  });
}

module.exports = {
  shopify,
  shopifyAuth,
  beginAuth,
  handleCallback,
  logout
};
