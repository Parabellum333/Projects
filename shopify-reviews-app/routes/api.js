const express = require('express');
const router = express.Router();
const db = require('../models/database');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

// Configurare multer pentru upload fișiere
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/reviews/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// Filtru pentru tipuri de fișiere acceptate
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|webm|mov|avi/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Doar imagini (JPEG, PNG, GIF, WebP) și video (MP4, WebM, MOV, AVI) sunt permise'));
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter
});

/**
 * GET /api/reviews - Listează recenzii pentru un produs
 */
router.get('/reviews', (req, res) => {
  try {
    const { shop, product_id, status = 'approved' } = req.query;
    
    if (!shop || !product_id) {
      return res.status(400).json({ error: 'Missing shop or product_id parameter' });
    }
    
    const shopRecord = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopRecord) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    const product = db.prepare(`
      SELECT id FROM products 
      WHERE shop_id = ? AND shopify_product_id = ?
    `).get(shopRecord.id, product_id);
    
    if (!product) {
      return res.json({ reviews: [], averageRating: 0, totalReviews: 0 });
    }
    
    // Obține recenzii aprobate
    const reviews = db.prepare(`
      SELECT r.*, 
             (SELECT GROUP_CONCAT(file_url || '|' || media_type) FROM review_media WHERE review_id = r.id) as media
      FROM reviews r
      WHERE r.shop_id = ? AND r.product_id = ? AND r.status = ?
      ORDER BY r.created_at DESC
    `).all(shopRecord.id, product.id, status);
    
    // Procesează media pentru fiecare recenzie
    const processedReviews = reviews.map(review => {
      const mediaItems = [];
      if (review.media) {
        const mediaStrings = review.media.split(',');
        mediaStrings.forEach(item => {
          const [fileUrl, mediaType] = item.split('|');
          mediaItems.push({ file_url: fileUrl, media_type: mediaType });
        });
      }
      
      return {
        ...review,
        media: mediaItems
      };
    });
    
    // Calculează rating mediu
    const avgResult = db.prepare(`
      SELECT AVG(rating) as avg_rating, COUNT(*) as total_count
      FROM reviews
      WHERE shop_id = ? AND product_id = ? AND status = 'approved'
    `).get(shopRecord.id, product.id);
    
    res.json({
      reviews: processedReviews,
      averageRating: parseFloat(avgResult.avg_rating || 0).toFixed(1),
      totalReviews: avgResult.total_count
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/reviews - Creează o recenzie nouă
 */
router.post('/reviews', upload.array('media', 10), async (req, res) => {
  try {
    const { shop, product_id, customer_email, customer_name, rating, title, body, review_token } = req.body;
    
    if (!shop || !product_id || !customer_email || !rating) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const ratingNum = parseInt(rating);
    if (ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    const shopRecord = db.prepare('SELECT id, access_token FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopRecord) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    // Obține setările shop-ului
    const settings = db.prepare('SELECT * FROM shop_settings WHERE shop_id = ?').get(shopRecord.id);
    
    // Găsește sau creează produsul
    let product = db.prepare(`
      SELECT id FROM products 
      WHERE shop_id = ? AND shopify_product_id = ?
    `).get(shopRecord.id, product_id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Determină statusul recenziei
    const status = settings.require_approval ? 'pending' : 'approved';
    
    // Generează token dacă nu există
    const token = review_token || crypto.randomBytes(32).toString('hex');
    
    // Inserează recenzia
    const result = db.prepare(`
      INSERT INTO reviews (shop_id, product_id, customer_email, customer_name, rating, title, body, status, review_token)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      shopRecord.id,
      product.id,
      customer_email,
      customer_name || null,
      ratingNum,
      title || null,
      body || null,
      status,
      token
    );
    
    const reviewId = result.lastInsertRowid;
    
    // Procesează fișierele încărcate
    let totalPoints = 0;
    
    if (req.files && req.files.length > 0) {
      const appUrl = process.env.APP_URL;
      
      for (const file of req.files) {
        const mediaType = file.mimetype.startsWith('video/') ? 'video' : 'image';
        const fileUrl = `${appUrl}/uploads/reviews/${file.filename}`;
        
        db.prepare(`
          INSERT INTO review_media (review_id, media_type, file_path, file_url)
          VALUES (?, ?, ?, ?)
        `).run(reviewId, mediaType, file.path, fileUrl);
        
        // Adaugă puncte pentru media
        if (settings.loyalty_points_enabled) {
          totalPoints += mediaType === 'video' ? settings.points_per_video : settings.points_per_photo;
        }
      }
    }
    
    // Adaugă puncte pentru recenzie
    if (settings.loyalty_points_enabled) {
      totalPoints += settings.points_per_review;
      
      // Log puncte
      db.prepare(`
        INSERT INTO loyalty_points (shop_id, customer_email, review_id, points, reason)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        shopRecord.id,
        customer_email,
        reviewId,
        totalPoints,
        `Review submission${req.files?.length > 0 ? ' with media' : ''}`
      );
    }
    
    // Trimite email de confirmare (opțional)
    // await sendReviewConfirmationEmail({...})
    
    res.json({
      success: true,
      message: status === 'pending' ? 'Recenzia a fost trimisă spre aprobare' : 'Mulțumim pentru recenzie!',
      reviewId,
      pointsEarned: totalPoints,
      status
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

/**
 * GET /api/reviews/:id - Obține detalii despre o recenzie
 */
router.get('/reviews/:id', (req, res) => {
  try {
    const review = db.prepare(`
      SELECT r.*, p.title as product_title,
             (SELECT GROUP_CONCAT(file_url || '|' || media_type) FROM review_media WHERE review_id = r.id) as media
      FROM reviews r
      LEFT JOIN products p ON r.product_id = p.id
      WHERE r.id = ?
    `).get(req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    // Procesează media
    const mediaItems = [];
    if (review.media) {
      const mediaStrings = review.media.split(',');
      mediaStrings.forEach(item => {
        const [fileUrl, mediaType] = item.split('|');
        mediaItems.push({ file_url: fileUrl, media_type: mediaType });
      });
    }
    
    res.json({
      ...review,
      media: mediaItems
    });
  } catch (error) {
    console.error('Error fetching review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/reviews/:id/approve - Aprobă o recenzie
 */
router.put('/reviews/:id/approve', (req, res) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Missing shop parameter' });
    }
    
    const shopRecord = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopRecord) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    db.prepare(`
      UPDATE reviews 
      SET status = 'approved', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND shop_id = ?
    `).run(req.params.id, shopRecord.id);
    
    res.json({ success: true, message: 'Review approved' });
  } catch (error) {
    console.error('Error approving review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/reviews/:id - Șterge o recenzie
 */
router.delete('/reviews/:id', (req, res) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({ error: 'Missing shop parameter' });
    }
    
    const shopRecord = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shop);
    
    if (!shopRecord) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    // Șterge media asociată
    db.prepare('DELETE FROM review_media WHERE review_id = ?').run(req.params.id);
    
    // Șterge recenzia
    db.prepare('DELETE FROM reviews WHERE id = ? AND shop_id = ?').run(req.params.id, shopRecord.id);
    
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
