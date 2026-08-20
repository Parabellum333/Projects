const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getDb } = require('../models/database');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../public/uploads/logos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'logo-' + req.session.shop + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|svg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, svg)'));
    }
  }
});

/**
 * Middleware to check authentication
 */
function requireAuth(req, res, next) {
  if (!req.session.shopifyAccessToken) {
    return res.redirect('/auth?shop=' + (req.session.shop || ''));
  }
  next();
}

router.use(requireAuth);

/**
 * GET /admin/branding - View branding settings
 */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    
    const stmt = db.prepare('SELECT * FROM branding_settings WHERE shop_id = ?');
    const branding = stmt.get(shopId);
    
    res.render('pages/branding', {
      title: 'Branding Settings',
      branding: branding || {
        logo_path: null,
        brand_colors: JSON.stringify({ primary: '#000000', secondary: '#ffffff' }),
        thank_you_message: 'Thank you for your order!'
      },
      success: null,
      error: null
    });
  } catch (error) {
    console.error('Branding view error:', error);
    res.render('pages/branding', {
      title: 'Branding Settings',
      branding: null,
      success: null,
      error: error.message
    });
  }
});

/**
 * POST /admin/branding - Save branding settings
 */
router.post('/', (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    const { brandColors, thankYouMessage } = req.body;
    
    // Parse brand colors
    let colors;
    try {
      colors = typeof brandColors === 'string' ? JSON.parse(brandColors) : brandColors;
    } catch (e) {
      colors = { primary: '#000000', secondary: '#ffffff' };
    }
    
    // Check if branding exists for this shop
    const existingStmt = db.prepare('SELECT id FROM branding_settings WHERE shop_id = ?');
    const existing = existingStmt.get(shopId);
    
    if (existing) {
      // Update existing
      const updateStmt = db.prepare(`
        UPDATE branding_settings 
        SET brand_colors = ?, thank_you_message = ?, updated_at = CURRENT_TIMESTAMP
        WHERE shop_id = ?
      `);
      updateStmt.run(JSON.stringify(colors), thankYouMessage, shopId);
    } else {
      // Insert new
      const insertStmt = db.prepare(`
        INSERT INTO branding_settings (shop_id, brand_colors, thank_you_message)
        VALUES (?, ?, ?)
      `);
      insertStmt.run(shopId, JSON.stringify(colors), thankYouMessage);
    }
    
    res.render('pages/branding', {
      title: 'Branding Settings',
      branding: {
        logo_path: req.body.currentLogo || null,
        brand_colors: JSON.stringify(colors),
        thank_you_message: thankYouMessage
      },
      success: 'Branding settings saved successfully!',
      error: null
    });
  } catch (error) {
    console.error('Branding save error:', error);
    res.render('pages/branding', {
      title: 'Branding Settings',
      branding: null,
      success: null,
      error: error.message
    });
  }
});

/**
 * POST /admin/branding/logo - Upload logo
 */
router.post('/logo', upload.single('logo'), (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const logoPath = '/uploads/logos/' + req.file.filename;
    
    // Check if branding exists for this shop
    const existingStmt = db.prepare('SELECT id FROM branding_settings WHERE shop_id = ?');
    const existing = existingStmt.get(shopId);
    
    if (existing) {
      // Update existing
      const updateStmt = db.prepare(`
        UPDATE branding_settings 
        SET logo_path = ?, updated_at = CURRENT_TIMESTAMP
        WHERE shop_id = ?
      `);
      updateStmt.run(logoPath, shopId);
    } else {
      // Insert new
      const insertStmt = db.prepare(`
        INSERT INTO branding_settings (shop_id, logo_path)
        VALUES (?, ?)
      `);
      insertStmt.run(shopId, logoPath);
    }
    
    res.json({ 
      success: true, 
      logoPath: logoPath,
      message: 'Logo uploaded successfully'
    });
  } catch (error) {
    console.error('Logo upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /admin/branding/logo - Delete logo
 */
router.delete('/logo', (req, res) => {
  try {
    const db = getDb();
    const shopId = req.session.shop;
    
    const updateStmt = db.prepare(`
      UPDATE branding_settings 
      SET logo_path = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE shop_id = ?
    `);
    updateStmt.run(shopId);
    
    res.json({ success: true, message: 'Logo deleted successfully' });
  } catch (error) {
    console.error('Logo delete error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
