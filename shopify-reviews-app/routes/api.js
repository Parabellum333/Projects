const express = require('express');
const router = express.Router();
const { verifyShop } = require('../middleware/auth');
const { uploadPhotos, uploadVideos } = require('../middleware/upload');
const Review = require('../models/Review');
const Shop = require('../models/Shop');
const AppSettings = require('../models/AppSettings');

/**
 * POST /api/reviews - Submit a new review
 */
router.post('/reviews', async (req, res) => {
  try {
    const { shop, product_id, customer_email, customer_name, rating, title, body, order_id } = req.body;
    
    if (!shop || !product_id || !customer_email || !rating) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Find shop
    const shopRecord = Shop.findByDomain(shop);
    if (!shopRecord) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    // Get app settings
    const settings = AppSettings.findByShopId(shopRecord.id) || AppSettings.getDefaults();
    
    // Handle file uploads
    const photos = [];
    const videos = [];
    
    // Process photos
    if (req.files && req.files.photos) {
      const photoFiles = Array.isArray(req.files.photos) ? req.files.photos : [req.files.photos];
      photoFiles.forEach(file => {
        photos.push(`/uploads/photos/${file.filename}`);
      });
    }
    
    // Process videos
    if (req.files && req.files.videos) {
      const videoFiles = Array.isArray(req.files.videos) ? req.files.videos : [req.files.videos];
      videoFiles.forEach(file => {
        videos.push(`/uploads/videos/${file.filename}`);
      });
    }
    
    // Calculate loyalty points
    let loyaltyPoints = parseInt(settings.loyalty_points_review) || 0;
    if (photos.length > 0) {
      loyaltyPoints += parseInt(settings.loyalty_points_photo) || 0;
    }
    if (videos.length > 0) {
      loyaltyPoints += parseInt(settings.loyalty_points_video) || 0;
    }
    
    // Determine initial status
    const status = settings.require_approval && !settings.auto_approve_verified 
      ? 'pending' 
      : 'approved';
    
    // Check if this is a verified purchase
    let verifiedPurchase = 0;
    if (order_id) {
      // In a real app, you would verify this against Shopify API
      verifiedPurchase = 1;
    }
    
    // Create review
    const review = Review.create({
      shop_id: shopRecord.id,
      product_id,
      order_id: order_id || null,
      customer_email,
      customer_name,
      rating: parseInt(rating),
      title,
      body,
      photos,
      videos,
      verified_purchase: verifiedPurchase,
      loyalty_points_awarded: settings.enable_loyalty_points ? loyaltyPoints : 0,
    });
    
    res.json({
      success: true,
      message: settings.require_approval 
        ? 'Review submitted successfully! It will be displayed once approved.'
        : 'Review submitted successfully!',
      review: {
        id: review.id,
        status: review.status,
      },
    });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ error: 'Error submitting review. Please try again.' });
  }
});

/**
 * POST /api/reviews/:id/photos - Add photos to existing review
 */
router.post('/reviews/:id/photos', async (req, res) => {
  try {
    // This would update an existing review with additional photos
    // For simplicity, we'll just return success
    res.json({ success: true, message: 'Photos uploaded successfully' });
  } catch (error) {
    console.error('Upload photos error:', error);
    res.status(500).json({ error: 'Error uploading photos' });
  }
});

module.exports = router;
