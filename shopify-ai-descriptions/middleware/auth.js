const db = require('../db/database');

function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.shop && req.session.accessToken) {
    return next();
  }
  
  const shop = req.query.shop;
  if (shop) {
    return res.redirect(`/auth?shop=${shop}`);
  }
  
  return res.redirect('/auth');
}

function getShopByDomain(shopDomain) {
  const stmt = db.prepare('SELECT * FROM shops WHERE shop_domain = ?');
  return stmt.get(shopDomain);
}

function saveShopSession(shopDomain, accessToken, scope) {
  const existingShop = getShopByDomain(shopDomain);
  
  if (existingShop) {
    const stmt = db.prepare(`
      UPDATE shops 
      SET access_token = ?, scope = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE shop_domain = ?
    `);
    stmt.run(accessToken, scope, shopDomain);
    return existingShop.id;
  } else {
    const stmt = db.prepare(`
      INSERT INTO shops (shop_domain, access_token, scope) 
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(shopDomain, accessToken, scope);
    return result.lastInsertRowid;
  }
}

function getShopById(shopId) {
  const stmt = db.prepare('SELECT * FROM shops WHERE id = ?');
  return stmt.get(shopId);
}

module.exports = {
  ensureAuthenticated,
  getShopByDomain,
  saveShopSession,
  getShopById
};
