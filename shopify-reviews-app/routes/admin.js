const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { requireAuth } = require('../middleware/verify-shopify');

/**
 * Middleware pentru a verifica dacă shop-ul este autentificat
 */
router.use((req, res, next) => {
  if (!req.session || !req.session.shop) {
    return res.redirect('/auth');
  }
  
  // Încarcă shop info
  const shop = db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(req.session.shop);
  if (!shop) {
    req.session.destroy();
    return res.redirect('/auth');
  }
  
  req.shop = shop;
  next();
});

/**
 * Dashboard principal
 */
router.get('/dashboard', (req, res) => {
  const shopId = req.shop.id;
  
  // Statistici generale
  const stats = {
    totalReviews: db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ?').get(shopId).count,
    pendingReviews: db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ? AND status = ?').get(shopId, 'pending').count,
    approvedReviews: db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ? AND status = ?').get(shopId, 'approved').count,
    rejectedReviews: db.prepare('SELECT COUNT(*) as count FROM reviews WHERE shop_id = ? AND status = ?').get(shopId, 'rejected').count,
    totalMedia: db.prepare('SELECT COUNT(*) as count FROM review_media rm JOIN reviews r ON rm.review_id = r.id WHERE r.shop_id = ?').get(shopId).count
  };
  
  // Recenzii recente
  const recentReviews = db.prepare(`
    SELECT r.*, p.title as product_title, p.image_url as product_image,
           (SELECT COUNT(*) FROM review_media WHERE review_id = r.id) as media_count
    FROM reviews r
    LEFT JOIN products p ON r.product_id = p.id
    WHERE r.shop_id = ?
    ORDER BY r.created_at DESC
    LIMIT 10
  `).all(shopId);
  
  // Setări shop
  const settings = db.prepare('SELECT * FROM shop_settings WHERE shop_id = ?').get(shopId);
  
  res.render('admin/dashboard', {
    shop: req.shop,
    stats,
    recentReviews,
    settings,
    appUrl: process.env.APP_URL
  });
});

/**
 * Pagina toate recenziile
 */
router.get('/reviews', (req, res) => {
  const shopId = req.shop.id;
  const statusFilter = req.query.status || 'all';
  
  let query = `
    SELECT r.*, p.title as product_title, p.image_url as product_image,
           (SELECT GROUP_CONCAT(file_url) FROM review_media WHERE review_id = r.id) as media_urls
    FROM reviews r
    LEFT JOIN products p ON r.product_id = p.id
    WHERE r.shop_id = ?
  `;
  
  const params = [shopId];
  
  if (statusFilter !== 'all') {
    query += ' AND r.status = ?';
    params.push(statusFilter);
  }
  
  query += ' ORDER BY r.created_at DESC';
  
  const reviews = db.prepare(query).all(...params);
  
  res.render('admin/reviews', {
    shop: req.shop,
    reviews,
    currentFilter: statusFilter,
    appUrl: process.env.APP_URL
  });
});

/**
 * Aprobă o recenzie
 */
router.post('/reviews/:id/approve', (req, res) => {
  const shopId = req.shop.id;
  const reviewId = req.params.id;
  
  try {
    db.prepare(`
      UPDATE reviews 
      SET status = 'approved', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND shop_id = ?
    `).run(reviewId, shopId);
    
    res.json({ success: true, message: 'Recenzie aprobată!' });
  } catch (error) {
    console.error('Error approving review:', error);
    res.status(500).json({ success: false, message: 'Eroare la aprobarea recenziei' });
  }
});

/**
 * Respinge o recenzie
 */
router.post('/reviews/:id/reject', (req, res) => {
  const shopId = req.shop.id;
  const reviewId = req.params.id;
  
  try {
    db.prepare(`
      UPDATE reviews 
      SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND shop_id = ?
    `).run(reviewId, shopId);
    
    res.json({ success: true, message: 'Recenzie respinsă!' });
  } catch (error) {
    console.error('Error rejecting review:', error);
    res.status(500).json({ success: false, message: 'Eroare la respingerea recenziei' });
  }
});

/**
 * Șterge o recenzie
 */
router.delete('/reviews/:id', (req, res) => {
  const shopId = req.shop.id;
  const reviewId = req.params.id;
  
  try {
    // Șterge mai întâi media asociată
    db.prepare('DELETE FROM review_media WHERE review_id = ?').run(reviewId);
    
    // Șterge recenzia
    db.prepare('DELETE FROM reviews WHERE id = ? AND shop_id = ?').run(reviewId, shopId);
    
    res.json({ success: true, message: 'Recenzie ștearsă!' });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ success: false, message: 'Eroare la ștergerea recenziei' });
  }
});

/**
 * Pagina setări
 */
router.get('/settings', (req, res) => {
  const shopId = req.shop.id;
  const settings = db.prepare('SELECT * FROM shop_settings WHERE shop_id = ?').get(shopId);
  
  res.render('admin/settings', {
    shop: req.shop,
    settings,
    appUrl: process.env.APP_URL
  });
});

/**
 * Salvează setările
 */
router.post('/settings', (req, res) => {
  const shopId = req.shop.id;
  const {
    widget_primary_color,
    widget_star_color,
    widget_background_color,
    widget_position,
    show_photos,
    show_videos,
    require_approval,
    loyalty_points_enabled,
    points_per_review,
    points_per_photo,
    points_per_video
  } = req.body;
  
  try {
    db.prepare(`
      UPDATE shop_settings
      SET widget_primary_color = ?,
          widget_star_color = ?,
          widget_background_color = ?,
          widget_position = ?,
          show_photos = ?,
          show_videos = ?,
          require_approval = ?,
          loyalty_points_enabled = ?,
          points_per_review = ?,
          points_per_photo = ?,
          points_per_video = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE shop_id = ?
    `).run(
      widget_primary_color || '#3b82f6',
      widget_star_color || '#fbbf24',
      widget_background_color || '#ffffff',
      widget_position || 'below_description',
      show_photos ? 1 : 0,
      show_videos ? 1 : 0,
      require_approval ? 1 : 0,
      loyalty_points_enabled ? 1 : 0,
      parseInt(points_per_review) || 10,
      parseInt(points_per_photo) || 5,
      parseInt(points_per_video) || 15,
      shopId
    );
    
    res.json({ success: true, message: 'Setări salvate!' });
  } catch (error) {
    console.error('Error saving settings:', error);
    res.status(500).json({ success: false, message: 'Eroare la salvarea setărilor' });
  }
});

/**
 * Pagina produse
 */
router.get('/products', (req, res) => {
  const shopId = req.shop.id;
  
  const products = db.prepare(`
    SELECT p.*, 
           (SELECT COUNT(*) FROM reviews WHERE product_id = p.id AND status = 'approved') as review_count,
           (SELECT AVG(rating) FROM reviews WHERE product_id = p.id AND status = 'approved') as avg_rating
    FROM products p
    WHERE p.shop_id = ?
    ORDER BY p.created_at DESC
  `).all(shopId);
  
  res.render('admin/products', {
    shop: req.shop,
    products,
    appUrl: process.env.APP_URL
  });
});

module.exports = router;
