const express = require('express');
const router = express.Router();

module.exports = function(db, authMiddleware) {
  // Settings page
  router.get('/', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    const shop = req.shop;
    const settings = db.getAllSettings(shop.id);

    // Convert settings array to object for easier access
    const settingsObj = {};
    settings.forEach(s => {
      settingsObj[s.setting_key] = s.setting_value;
    });

    res.render('dashboard/settings', {
      shop,
      settings: settingsObj
    });
  });

  // Update settings
  router.post('/update', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    try {
      const shop = req.shop;
      const { 
        auto_update_price, 
        auto_update_inventory, 
        price_markup_percentage,
        sync_frequency 
      } = req.body;

      // Save each setting
      db.setSetting(shop.id, 'auto_update_price', auto_update_price === 'on' ? 'true' : 'false');
      db.setSetting(shop.id, 'auto_update_inventory', auto_update_inventory === 'on' ? 'true' : 'false');
      db.setSetting(shop.id, 'price_markup_percentage', price_markup_percentage || '30');
      db.setSetting(shop.id, 'sync_frequency', sync_frequency || '6');

      res.json({ success: true, message: 'Settings updated successfully' });
    } catch (error) {
      console.error('Settings update error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
