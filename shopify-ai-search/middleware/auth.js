const session = require('express-session');
const { shopifyApi } = require('@shopify/shopify-api');
const config = require('../config/config');

// Initialize Shopify API for middleware
const shopify = shopifyApi({
  apiKey: config.shopify.apiKey,
  apiSecret: config.shopify.apiSecret,
  scopes: config.shopify.scopes,
  hostName: config.shopify.host.replace(/^https?:\/\//, ''),
  apiVersion: '2023-10',
  isEmbeddedApp: false,
});

// Session configuration
const sessionMiddleware = session({
  secret: config.app.sessionSecret,
  resave: false,
  saveUninitialized: true,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  },
});

// Verify Shopify HMAC for auth callbacks
const verifyRequest = async (req, res, next) => {
  const shop = req.query.shop || req.body.shop;
  
  if (!shop) {
    return res.status(400).render('error', { 
      message: 'No shop provided' 
    });
  }

  try {
    const sessionObj = await shopify.auth.begin({
      shop,
      callbackPath: '/auth/callback',
      isOnline: false,
      rawRequest: req,
      rawResponse: res,
    });

    req.session.shopifySession = sessionObj;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).render('error', { 
      message: 'Authentication failed' 
    });
  }
};

// Check if user is authenticated with Shopify
const ensureAuthenticated = (req, res, next) => {
  const sessionData = req.session.shopifyAccessToken;
  
  if (!sessionData) {
    return res.redirect('/auth');
  }
  
  next();
};

// Ensure shop is provided
const ensureShop = (req, res, next) => {
  const shop = req.query.shop || req.body.shop || req.session.shop;
  
  if (!shop) {
    return res.render('error', { 
      message: 'No shop specified. Please provide a shop parameter.' 
    });
  }
  
  req.shop = shop;
  next();
};

module.exports = {
  sessionMiddleware,
  verifyRequest,
  ensureAuthenticated,
  ensureShop,
  shopify,
};
