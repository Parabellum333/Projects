const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { verifyShopifyHMAC } = require('../middleware/verify-shopify');
const { scheduleReviewRequest } = require('../utils/cron');

/**
 * Webhook orders/fulfilled
 * Se declanșează când o comandă este livrată
 */
router.post('/orders/fulfilled', verifyShopifyHMAC, async (req, res) => {
  try {
    const order = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    
    if (!shopDomain) {
      return res.status(400).json({ error: 'Missing shop domain header' });
    }
    
    // Verifică dacă shop-ul există în baza de date
    const shop = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shopDomain);
    
    if (!shop) {
      console.log(`Shop ${shopDomain} not found in database. Ignoring webhook.`);
      return res.status(200).json({ message: 'Shop not installed, ignoring webhook' });
    }
    
    // Extrage informațiile din comandă
    const orderId = order.id;
    const customerEmail = order.email;
    const customerName = order.customer ? `${order.customer.first_name} ${order.customer.last_name}` : '';
    
    // Programează email de recenzie pentru fiecare produs din comandă
    if (order.line_items && order.line_items.length > 0) {
      for (const item of order.line_items) {
        // Încearcă să găsești produsul în baza de date
        let product = db.prepare(`
          SELECT id FROM products 
          WHERE shop_id = ? AND shopify_product_id = ?
        `).get(shop.id, item.product_id);
        
        // Dacă nu există, îl creează
        if (!product && item.product_id) {
          const insertResult = db.prepare(`
            INSERT INTO products (shop_id, shopify_product_id, title, handle, image_url)
            VALUES (?, ?, ?, ?, ?)
          `).run(
            shop.id,
            item.product_id,
            item.title,
            item.handle || null,
            item.image?.src || null
          );
          product = { id: insertResult.lastInsertRowid };
        }
        
        // Programează request de recenzie (7 zile de la livrare)
        scheduleReviewRequest(
          shop.id,
          orderId,
          customerEmail,
          customerName,
          product ? product.id : null,
          7 // zile
        );
      }
    }
    
    console.log(`Webhook processed for order ${orderId} from ${shopDomain}`);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Webhook products/update
 * Actualizează informațiile despre produs când se schimbă în Shopify
 */
router.post('/products/update', verifyShopifyHMAC, (req, res) => {
  try {
    const product = req.body;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    
    if (!shopDomain) {
      return res.status(400).json({ error: 'Missing shop domain header' });
    }
    
    const shop = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shopDomain);
    
    if (!shop) {
      return res.status(200).json({ message: 'Shop not installed' });
    }
    
    // Actualizează sau creează produsul
    const existingProduct = db.prepare(`
      SELECT id FROM products 
      WHERE shop_id = ? AND shopify_product_id = ?
    `).get(shop.id, product.id);
    
    if (existingProduct) {
      db.prepare(`
        UPDATE products
        SET title = ?, handle = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(product.title, product.handle, product.images?.[0]?.src || null, existingProduct.id);
    } else {
      db.prepare(`
        INSERT INTO products (shop_id, shopify_product_id, title, handle, image_url)
        VALUES (?, ?, ?, ?, ?)
      `).run(shop.id, product.id, product.title, product.handle, product.images?.[0]?.src || null);
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing product webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
