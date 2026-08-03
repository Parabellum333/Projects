const cron = require('node-cron');
const db = require('../models/database');
const { sendReviewRequestEmail } = require('./email');

/**
 * Rulează în fiecare minut pentru a verifica și trimite emailuri programate
 */
function startReviewRequestCron() {
  // Verifică în fiecare minut
  cron.schedule('* * * * *', async () => {
    console.log('Running scheduled review request check...');
    
    const now = new Date().toISOString();
    
    // Găsește toate request-urile programate pentru acum sau în trecut
    const pendingRequests = db.prepare(`
      SELECT rr.*, s.shop_domain, p.title as product_title, p.image_url
      FROM review_requests rr
      JOIN shops s ON rr.shop_id = s.id
      LEFT JOIN products p ON rr.product_id = p.id
      WHERE rr.status = 'pending' AND rr.scheduled_at <= ?
    `).all(now);
    
    for (const request of pendingRequests) {
      try {
        // Generează link unic pentru recenzie
        const reviewToken = require('crypto').randomBytes(32).toString('hex');
        
        // Salvează token-ul în review (va fi creat când clientul accesează link-ul)
        // Pentru acum, actualizăm statusul request-ului
        
        const reviewLink = `${process.env.APP_URL}/review/submit?token=${reviewToken}&shop=${request.shop_domain}`;
        
        // Trimite email
        const result = await sendReviewRequestEmail({
          customerEmail: request.customer_email,
          customerName: request.customer_name,
          productName: request.product_title || 'produsul tău',
          productImage: request.image_url,
          reviewLink
        });
        
        if (result.success) {
          // Actualizează statusul
          db.prepare(`
            UPDATE review_requests 
            SET status = 'sent', sent_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(request.id);
          
          console.log(`Review request email sent to ${request.customer_email} for order ${request.order_id}`);
        } else {
          console.error(`Failed to send email to ${request.customer_email}:`, result.error);
        }
      } catch (error) {
        console.error(`Error processing review request ${request.id}:`, error);
      }
    }
  });
  
  console.log('Review request cron job started');
}

/**
 * Programează un email de recenzie pentru o comandă
 * @param {number} shopId - ID-ul shop-ului
 * @param {number} orderId - ID-ul comenzii
 * @param {string} customerEmail - Email client
 * @param {string} customerName - Nume client
 * @param {number|null} productId - ID produs (opțional)
 * @param {number} delayDays - Zile până la trimitere (default: 7)
 */
function scheduleReviewRequest(shopId, orderId, customerEmail, customerName, productId = null, delayDays = 7) {
  const scheduledAt = new Date();
  scheduledAt.setDate(scheduledAt.getDate() + delayDays);
  
  const stmt = db.prepare(`
    INSERT INTO review_requests (shop_id, order_id, customer_email, customer_name, product_id, scheduled_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(shopId, orderId, customerEmail, customerName, productId, scheduledAt.toISOString());
  
  console.log(`Scheduled review request for order ${orderId} on ${scheduledAt.toISOString()}`);
}

module.exports = {
  startReviewRequestCron,
  scheduleReviewRequest
};
