// Middleware pentru verificarea autentificării
function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.accountId) {
    return next();
  }
  req.session.returnTo = req.originalUrl;
  res.redirect('/login');
}

// Middleware pentru verificare cont activ
function ensureActiveAccount(req, res, next) {
  if (req.session && req.session.accountId) {
    return next();
  }
  res.redirect('/login');
}

// Middleware pentru a adăuga account la request
function loadAccount(req, res, next) {
  if (req.session && req.session.accountId) {
    const Account = require('../models/Account');
    Account.getById(req.session.accountId, (err, account) => {
      if (err || !account) {
        req.session.destroy();
        return res.redirect('/login');
      }
      req.account = account;
      next();
    });
  } else {
    next();
  }
}

module.exports = {
  ensureAuthenticated,
  ensureActiveAccount,
  loadAccount
};
