const express = require('express');
const router = express.Router();
const { verifyAuth, loadAppSettings } = require('../middleware/auth');
const Review = require('../models/Review');
const AppSettings = require('../models/AppSettings');
const shopify = require('../config/shopify');

/**
 * GET /admin - Dashboard home
 */
router.get('/', verifyAuth, loadAppSettings, async (req, res) => {
  try {
    const stats = Review.getStats(req.shop.id);
    
    // Get recent reviews
    const recentReviews = Review.findByShop(req.shop.id, null).slice(0, 10);
    
    res.render('admin/dashboard', {
      shop: req.shop,
      settings: req.appSettings,
      stats,
      recentReviews,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).send('Error loading dashboard');
  }
});

/**
 * GET /admin/reviews - List all reviews
 */
router.get('/reviews', verifyAuth, loadAppSettings, async (req, res) => {
  try {
    const { status } = req.query;
    const reviews = Review.findByShop(req.shop.id, status || null);
    
    res.render('admin/reviews', {
      shop: req.shop,
      settings: req.appSettings,
      reviews,
      currentFilter: status || 'all',
    });
  } catch (error) {
    console.error('Reviews list error:', error);
    res.status(500).send('Error loading reviews');
  }
});

/**
 * POST /admin/reviews/:id/approve - Approve a review
 */
router.post('/reviews/:id/approve', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const review = Review.findById(id);
    
    if (!review || review.shop_id !== req.shop.id) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    Review.approve(id);
    res.json({ success: true, message: 'Review approved' });
  } catch (error) {
    console.error('Approve review error:', error);
    res.status(500).json({ error: 'Error approving review' });
  }
});

/**
 * POST /admin/reviews/:id/reject - Reject a review
 */
router.post('/reviews/:id/reject', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const review = Review.findById(id);
    
    if (!review || review.shop_id !== req.shop.id) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    Review.reject(id);
    res.json({ success: true, message: 'Review rejected' });
  } catch (error) {
    console.error('Reject review error:', error);
    res.status(500).json({ error: 'Error rejecting review' });
  }
});

/**
 * DELETE /admin/reviews/:id - Delete a review
 */
router.delete('/reviews/:id', verifyAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const review = Review.findById(id);
    
    if (!review || review.shop_id !== req.shop.id) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    Review.delete(id);
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Error deleting review' });
  }
});

/**
 * GET /admin/settings - Settings page
 */
router.get('/settings', verifyAuth, loadAppSettings, async (req, res) => {
  res.render('admin/settings', {
    shop: req.shop,
    settings: req.appSettings,
    message: null,
  });
});

/**
 * POST /admin/settings - Update settings
 */
router.post('/settings', verifyAuth, async (req, res) => {
  try {
    const settings = {
      widget_color_primary: req.body.widget_color_primary,
      widget_color_secondary: req.body.widget_color_secondary,
      widget_position: req.body.widget_position,
      show_photos: req.body.show_photos ? 1 : 0,
      show_videos: req.body.show_videos ? 1 : 0,
      require_approval: req.body.require_approval ? 1 : 0,
      auto_approve_verified: req.body.auto_approve_verified ? 1 : 0,
      enable_loyalty_points: req.body.enable_loyalty_points ? 1 : 0,
      loyalty_points_review: parseInt(req.body.loyalty_points_review) || 10,
      loyalty_points_photo: parseInt(req.body.loyalty_points_photo) || 20,
      loyalty_points_video: parseInt(req.body.loyalty_points_video) || 30,
      email_subject: req.body.email_subject,
      email_delay_days: parseInt(req.body.email_delay_days) || 7,
    };
    
    AppSettings.createOrUpdate(req.shop.id, settings);
    
    res.render('admin/settings', {
      shop: req.shop,
      settings: AppSettings.findByShopId(req.shop.id),
      message: 'Settings saved successfully!',
    });
  } catch (error) {
    console.error('Save settings error:', error);
    res.render('admin/settings', {
      shop: req.shop,
      settings: req.body,
      message: 'Error saving settings. Please try again.',
    });
  }
});

/**
 * GET /admin/install-script - Get script tag code for theme
 */
router.get('/install-script', verifyAuth, async (req, res) => {
  try {
    const appUrl = process.env.APP_URL;
    const shopDomain = req.shop.shop_domain.replace('.myshopify.com', '');
    
    const scriptCode = `
<!-- Shopify Reviews App Widget -->
<div id="reviews-widget-container"></div>
<script src="${appUrl}/widget/script.js?shop=${shopDomain}"></script>
<link rel="stylesheet" href="${appUrl}/widget/styles.css?shop=${shopDomain}">
<!-- End Reviews Widget -->
    `.trim();
    
    res.render('admin/install-script', {
      shop: req.shop,
      scriptCode,
      appUrl,
      shopDomain,
    });
  } catch (error) {
    console.error('Install script error:', error);
    res.status(500).send('Error generating script');
  }
});

module.exports = router;
