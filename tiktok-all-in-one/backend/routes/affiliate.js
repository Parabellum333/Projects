const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get affiliate videos
router.get('/videos', async (req, res) => {
  try {
    const database = db.getDb();
    const videos = database.prepare(`
      SELECT av.*, p.name as product_name, p.price, p.image_url
      FROM affiliate_videos av
      LEFT JOIN products p ON av.product_id = p.id
      WHERE av.user_id = ?
      ORDER BY av.created_at DESC
    `).all(req.user.id);
    
    res.json({ success: true, data: videos });
  } catch (error) {
    console.error('Error fetching affiliate videos:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate affiliate video script
router.post('/generate-script', async (req, res) => {
  try {
    const { productId } = req.body;
    const database = db.getDb();
    
    const product = database.prepare(
      'SELECT * FROM products WHERE id = ?'
    ).get(productId);
    
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    
    // In production, this would call OpenAI API
    const script = `🎬 Hook: "Acest produs mi-a schimbat viața!"\n\n📝 Body:\n- Prezintă problema\n- Arată soluția (produsul)\n- Demonstrează beneficiile\n\n🎯 CTA: "Link în bio pentru discount!"`;
    
    res.json({ success: true, data: { script, product } });
  } catch (error) {
    console.error('Error generating script:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create affiliate video project
router.post('/videos', async (req, res) => {
  try {
    const database = db.getDb();
    const { product_id, video_script, voiceover_enabled, music_track } = req.body;
    
    const result = database.prepare(`
      INSERT INTO affiliate_videos (
        user_id, product_id, video_script, status,
        voiceover_enabled, music_track
      ) VALUES (?, ?, ?, 'draft', ?, ?)
    `).run(
      req.user.id,
      product_id,
      video_script,
      voiceover_enabled ? 1 : 0,
      music_track || ''
    );
    
    res.json({ 
      success: true, 
      message: 'Affiliate video project created',
      videoId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error creating video:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
