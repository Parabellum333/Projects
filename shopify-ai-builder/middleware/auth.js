const config = require('../config/config');

function ensureSession(req, res, next) {
  if (!req.session || !req.session.shopifyStoreId) {
    return res.redirect('/auth/login');
  }
  next();
}

function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.shopifyAccessToken) {
    return next();
  }
  return res.redirect('/auth/login');
}

function setLocalVariables(req, res, next) {
  res.locals.store = req.session.store || null;
  res.locals.isAuthenticated = !!(req.session && req.session.shopifyAccessToken);
  next();
}

module.exports = {
  ensureSession,
  ensureAuthenticated,
  setLocalVariables
};
