module.exports = {
  requireAuth: (req, res, next) => {
    if (req.session && req.session.userId) {
      return next();
    }
    return res.redirect('/auth/google');
  },

  ensureAuthenticated: (req, res, next) => {
    if (req.session && req.session.userId) {
      res.locals.user = req.session.user;
      res.locals.isAuthenticated = true;
      return next();
    }
    res.locals.isAuthenticated = false;
    return next();
  }
};
