const express = require('express');
const router = express.Router();
const Shop = require('../models/Shop');
const Setting = require('../models/Setting');
const NotificationCache = require('../models/NotificationCache');
const ShopifyService = require('../services/ShopifyService');

// Middleware to check if shop is authenticated
function requireAuth(req, res, next) {
  const shopDomain = req.query.shop || req.body.shop;
  
  if (!shopDomain) {
    return res.redirect('/auth?error=Magazinul nu este specificat');
  }

  const shop = Shop.findByDomain(shopDomain);
  
  if (!shop) {
    return res.redirect('/auth?error=Magazinul nu este autentificat');
  }

  req.shop = shop;
  next();
}

// Dashboard
router.get('/', requireAuth, async (req, res) => {
  try {
    const shop = req.shop;
    const settings = Setting.findByShopId(shop.id) || Setting.createDefault(shop.id);
    const notifications = NotificationCache.findByShopId(shop.id, 10);
    
    // Create session for API calls
    const session = await ShopifyService.getSession(shop.shop_domain, shop.access_token);
    const shopInfo = await ShopifyService.getShopInfo(session);

    res.render('dashboard', {
      shop: shop,
      shopInfo: shopInfo,
      settings: settings,
      notifications: notifications,
      shopDomain: shop.shop_domain,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).send('Eroare la încărcarea dashboard-ului');
  }
});

// Get settings as JSON (for AJAX)
router.get('/settings/json', requireAuth, (req, res) => {
  const shop = req.shop;
  const settings = Setting.findByShopId(shop.id) || Setting.createDefault(shop.id);
  res.json(settings);
});

// Update settings
router.post('/settings', requireAuth, (req, res) => {
  try {
    const shop = req.shop;
    const { 
      enabled, 
      notification_text, 
      emoji, 
      bg_color, 
      text_color, 
      display_time, 
      position, 
      show_image,
      max_notifications 
    } = req.body;

    const updatedSettings = Setting.update(shop.id, {
      enabled: enabled === 'on' ? 1 : 0,
      notification_text,
      emoji,
      bg_color,
      text_color,
      display_time: parseInt(display_time) || 5000,
      position,
      show_image: show_image === 'on' ? 1 : 0,
      max_notifications: parseInt(max_notifications) || 5,
    });

    res.redirect(`/dashboard?shop=${shop.shop_domain}&success=settings_saved`);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).send('Eroare la salvarea setărilor');
  }
});

// Sync orders manually
router.post('/sync-orders', requireAuth, async (req, res) => {
  try {
    const shop = req.shop;
    const session = await ShopifyService.getSession(shop.shop_domain, shop.access_token);
    
    const count = await ShopifyService.syncOrdersToCache(shop.id, session);
    
    res.json({ success: true, message: `${count} comenzi sincronizate` });
  } catch (error) {
    console.error('Sync orders error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Install/update script tag
router.post('/install-script', requireAuth, async (req, res) => {
  try {
    const shop = req.shop;
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const scriptSrc = `${appUrl}/widget.js?shop=${shop.shop_domain}`;

    const session = await ShopifyService.getSession(shop.shop_domain, shop.access_token);
    
    const scriptTag = await ShopifyService.createScriptTag(session, scriptSrc);
    
    res.json({ success: true, scriptTag });
  } catch (error) {
    console.error('Install script error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Remove script tag
router.post('/remove-script', requireAuth, async (req, res) => {
  try {
    const shop = req.shop;
    const session = await ShopifyService.getSession(shop.shop_domain, shop.access_token);
    
    const scriptTags = await ShopifyService.getAllScriptTags(session);
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    
    // Find and remove our script tag
    let removed = false;
    for (const tag of scriptTags) {
      if (tag.src && tag.src.includes('/widget.js')) {
        await ShopifyService.deleteScriptTag(session, tag.id);
        removed = true;
        break;
      }
    }

    res.json({ success: true, removed });
  } catch (error) {
    console.error('Remove script error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get notifications data (API endpoint for widget)
router.get('/api/notifications', requireAuth, (req, res) => {
  try {
    const shop = req.shop;
    const settings = Setting.findByShopId(shop.id);
    const notifications = NotificationCache.findByShopId(shop.id, 50);

    res.json({
      success: true,
      enabled: settings?.enabled === 1,
      settings: {
        notification_text: settings?.notification_text || '{customer} a cumpărat {product}',
        emoji: settings?.emoji || '🛒',
        bg_color: settings?.bg_color || '#2c3e50',
        text_color: settings?.text_color || '#ffffff',
        display_time: settings?.display_time || 5000,
        position: settings?.position || 'bottom-left',
        show_image: settings?.show_image === 1,
        max_notifications: settings?.max_notifications || 5,
      },
      notifications: notifications.map(n => ({
        customer_name: n.customer_name,
        product_name: n.product_name,
        product_image: n.product_image,
        variant_title: n.variant_title,
        quantity: n.quantity,
        created_at: n.created_at,
      })),
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
