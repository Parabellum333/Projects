const twilio = require('twilio');
const SMSTemplate = require('../models/SMSTemplate');
const Cart = require('../models/Cart');

class SMSService {
  constructor() {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.client = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );
    } else {
      console.log('Twilio credentials not configured');
      this.client = null;
    }
  }

  async sendSMS(to, body) {
    if (!this.client) {
      console.log('Twilio client not initialized');
      return { success: false, error: 'Twilio not configured' };
    }

    try {
      const message = await this.client.messages.create({
        body,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
      });

      return { success: true, messageId: message.sid };
    } catch (error) {
      console.error('Error sending SMS:', error);
      return { success: false, error: error.message };
    }
  }

  personalizeTemplate(template, cart, shopName) {
    let personalizedBody = template.body;

    const replacements = {
      '{{customer_name}}': cart.customer_name || 'Client dragă',
      '{{total_price}}': cart.total_price.toFixed(2),
      '{{currency}}': cart.currency || 'RON',
      '{{recovery_url}}': cart.recovery_url,
      '{{shop_name}}': shopName
    };

    for (const [placeholder, value] of Object.entries(replacements)) {
      personalizedBody = personalizedBody.replace(new RegExp(placeholder, 'g'), value);
    }

    return personalizedBody;
  }

  async sendRecoverySMS(shopId, cart) {
    const templates = await SMSTemplate.findByShopId(shopId);
    const template = templates.find(t => t.enabled);

    if (!template) {
      console.log('No SMS template found');
      return null;
    }

    if (!cart.customer_phone) {
      console.log('No phone number for customer');
      return null;
    }

    const shop = await this.getShopInfo(shopId);
    const personalizedBody = this.personalizeTemplate(template, cart, shop.shop_domain);

    // Format phone number if needed
    let phoneNumber = cart.customer_phone;
    if (!phoneNumber.startsWith('+')) {
      phoneNumber = '+40' + phoneNumber.replace(/^0/, '');
    }

    const result = await this.sendSMS(phoneNumber, personalizedBody);

    if (result.success) {
      await Cart.update(cart.cart_id, {
        sms_sent: 1,
        sms_sent_at: new Date().toISOString()
      });
      await this.logSMS(cart.id, template.id, 'sent');
    } else {
      await this.logSMS(cart.id, template.id, 'failed', result.error);
    }

    return result;
  }

  async logSMS(cartId, templateId, status, errorMessage = null) {
    const db = require('../config/database');
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO sms_logs (cart_id, template_id, status, error_message)
         VALUES (?, ?, ?, ?)`,
        [cartId, templateId, status, errorMessage],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  async getShopInfo(shopId) {
    const Shop = require('../models/Shop');
    return await Shop.findById(shopId);
  }
}

module.exports = new SMSService();
