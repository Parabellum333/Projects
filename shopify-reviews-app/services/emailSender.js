const EmailQueue = require('../models/EmailQueue');
const Shop = require('../models/Shop');
const { sendReviewRequest } = require('../config/email');
require('dotenv').config();

/**
 * Process pending emails in the queue
 * This should be run periodically (e.g., every hour via cron)
 */
async function processEmailQueue() {
  try {
    const pendingEmails = EmailQueue.getPending();
    
    console.log(`Processing ${pendingEmails.length} pending emails...`);
    
    for (const email of pendingEmails) {
      try {
        const shop = Shop.findById(email.shop_id);
        if (!shop) {
          EmailQueue.delete(email.id);
          continue;
        }
        
        const shopDomain = `${shop.shop_domain}.myshopify.com`;
        const reviewLink = `${process.env.APP_URL}/review?shop=${shop.shop_domain}&product=${email.product_id}&order=${email.order_id}&email=${encodeURIComponent(email.customer_email)}`;
        
        const result = await sendReviewRequest({
          to: email.customer_email,
          customerName: email.customer_name,
          productName: email.product_title,
          productImage: null, // Could fetch from Shopify API
          reviewLink,
          shopName: shop.shop_name || shop.shop_domain,
          subject: 'We would love your review!',
        });
        
        if (result.success) {
          EmailQueue.markSent(email.id);
          console.log(`Email sent successfully to ${email.customer_email}`);
        } else {
          EmailQueue.markFailed(email.id);
          console.error(`Failed to send email to ${email.customer_email}: ${result.error}`);
        }
      } catch (error) {
        console.error(`Error processing email ${email.id}:`, error);
        EmailQueue.markFailed(email.id);
      }
    }
    
    console.log('Email queue processing completed');
  } catch (error) {
    console.error('Error in email queue processor:', error);
  }
}

// Run immediately and then every hour
processEmailQueue();
setInterval(processEmailQueue, 60 * 60 * 1000); // Every hour

module.exports = { processEmailQueue };
