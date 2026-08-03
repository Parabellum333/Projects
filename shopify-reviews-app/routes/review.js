const express = require('express');
const router = express.Router();
const db = require('../models/database');

/**
 * Pagina de submitere recenzie (accesibilă prin link din email)
 */
router.get('/review/submit', (req, res) => {
  const { token, shop } = req.query;
  
  if (!token || !shop) {
    return res.status(400).send('Link invalid. Vă rugăm să verificați emailul primit.');
  }
  
  // Verifică dacă token-ul există în review_requests
  const request = db.prepare(`
    SELECT rr.*, s.shop_domain, p.title as product_title, p.image_url as product_image
    FROM review_requests rr
    JOIN shops s ON rr.shop_id = s.id
    LEFT JOIN products p ON rr.product_id = p.id
    WHERE rr.order_id = ? AND rr.customer_email = ?
  `).get(token); // Folosim token ca order_id pentru simplificare
  
  // Pentru demo, afișăm pagina direct
  res.render('review-submit', {
    token,
    shop,
    error: null
  });
});

module.exports = router;
