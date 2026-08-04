const cron = require('node-cron');
const Cart = require('../models/cart');
const Shop = require('../models/shop');
const EmailTemplate = require('../models/email_template');
const SMSTemplate = require('../models/sms_template');
const emailService = require('./email_service');
const smsService = require('./sms_service');
const db = require('../models/database');

class RecoveryScheduler {
  constructor() {
    this.jobs = [];
  }

  start() {
    // Run every hour to check for carts that need emails/SMS
    const job = cron.schedule('0 * * * *', async () => {
      console.log('Running cart recovery scheduler...');
      await this.processRecoveryCampaigns();
    });

    this.jobs.push(job);
    console.log('Recovery scheduler started');
  }

  stop() {
    this.jobs.forEach(job => job.stop());
    this.jobs = [];
    console.log('Recovery scheduler stopped');
  }

  async processRecoveryCampaigns() {
    try {
      const shops = await Shop.getAll();
      
      for (const shop of shops) {
        await this.processShopRecovery(shop);
      }
    } catch (error) {
      console.error('Error processing recovery campaigns:', error);
    }
  }

  async processShopRecovery(shop) {
    const shopId = shop.id;
    const shopDomain = shop.shop_domain;

    // Get active email templates
    const emailTemplates = await EmailTemplate.findByShopId(shopId);
    const activeEmailTemplates = emailTemplates.filter(t => t.is_active);

    // Get active SMS templates
    const smsTemplates = await SMSTemplate.findByShopId(shopId);
    const activeSMSTemplates = smsTemplates.filter(t => t.is_active);

    // Process each template delay
    for (const template of activeEmailTemplates) {
      await this.sendEmailReminders(shop, template);
    }

    for (const template of activeSMSTemplates) {
      await this.sendSMSReminders(shop, template);
    }
  }

  async sendEmailReminders(shop, template) {
    const delayHours = template.delay_hours;
    const templateType = template.template_type;

    // Find carts that match the delay and haven't received this email yet
    const carts = await Cart.findAbandonedCartsForEmail(delayHours);
    
    const shopCarts = carts.filter(cart => cart.shop_id === shop.id);

    for (const cart of shopCarts) {
      try {
        // Check if this specific template was already sent
        const alreadySent = await this.checkEmailSent(cart.id, templateType);
        if (alreadySent) continue;

        // Personalize the template
        const personalizedContent = emailService.personalizeTemplate(
          template, 
          cart, 
          shop.shop_domain
        );
        
        const htmlContent = emailService.convertMarkdownToHtml(personalizedContent);

        // Send email
        const result = await emailService.sendEmail(
          cart.customer_email,
          template.subject,
          htmlContent,
          personalizedContent
        );

        if (result.success) {
          // Record that email was sent
          await this.recordEmailSent(cart.id, templateType, cart.customer_email, 'sent');
          console.log(`Email ${templateType} sent to ${cart.customer_email} for cart ${cart.cart_id}`);
        }
      } catch (error) {
        console.error(`Error sending email to ${cart.customer_email}:`, error);
      }
    }
  }

  async sendSMSReminders(shop, template) {
    const delayHours = template.delay_hours;
    const templateType = template.template_type;

    // Find carts that match the delay and haven't received this SMS yet
    const carts = await Cart.findAbandonedCartsForEmail(delayHours);
    const shopCarts = carts.filter(cart => cart.shop_id === shop.id && cart.customer_phone);

    for (const cart of shopCarts) {
      try {
        // Check if this specific template was already sent
        const alreadySent = await this.checkSMSSent(cart.id, templateType);
        if (alreadySent) continue;

        // Personalize the template
        const personalizedContent = smsService.personalizeTemplate(
          template, 
          cart, 
          shop.shop_domain
        );

        // Send SMS
        const result = await smsService.sendSMS(cart.customer_phone, personalizedContent);

        if (result.success) {
          // Record that SMS was sent
          await this.recordSMSSent(cart.id, templateType, cart.customer_phone, 'sent');
          console.log(`SMS ${templateType} sent to ${cart.customer_phone} for cart ${cart.cart_id}`);
        }
      } catch (error) {
        console.error(`Error sending SMS to ${cart.customer_phone}:`, error);
      }
    }
  }

  async checkEmailSent(cartId, templateType) {
    return new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM emails_sent WHERE cart_id = ? AND template_type = ?',
        [cartId, templateType],
        (err, row) => {
          if (err) reject(err);
          else resolve(!!row);
        }
      );
    });
  }

  async checkSMSSent(cartId, templateType) {
    return new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM sms_sent WHERE cart_id = ? AND template_type = ?',
        [cartId, templateType],
        (err, row) => {
          if (err) reject(err);
          else resolve(!!row);
        }
      );
    });
  }

  recordEmailSent(cartId, templateType, recipientEmail, status) {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO emails_sent (cart_id, template_type, recipient_email, status, sent_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
        [cartId, templateType, recipientEmail, status],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  recordSMSSent(cartId, templateType, recipientPhone, status) {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO sms_sent (cart_id, template_type, recipient_phone, status, sent_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
        [cartId, templateType, recipientPhone, status],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }
}

module.exports = new RecoveryScheduler();
