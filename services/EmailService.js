const nodemailer = require('nodemailer');
const EmailTemplate = require('../models/EmailTemplate');
const Cart = require('../models/Cart');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async sendEmail(to, subject, html) {
    try {
      const info = await this.transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        html
      });

      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }

  personalizeTemplate(template, cart, shopName) {
    let personalizedBody = template.body;
    let personalizedSubject = template.subject;

    // Replace placeholders
    const replacements = {
      '{{customer_name}}': cart.customer_name || 'Client dragă',
      '{{cart_items}}': this.formatCartItems(JSON.parse(cart.items)),
      '{{total_price}}': cart.total_price.toFixed(2),
      '{{currency}}': cart.currency || 'RON',
      '{{recovery_url}}': cart.recovery_url,
      '{{shop_name}}': shopName
    };

    for (const [placeholder, value] of Object.entries(replacements)) {
      personalizedBody = personalizedBody.replace(new RegExp(placeholder, 'g'), value);
      personalizedSubject = personalizedSubject.replace(new RegExp(placeholder, 'g'), value);
    }

    return {
      subject: personalizedSubject,
      body: personalizedBody
    };
  }

  formatCartItems(items) {
    if (!items || items.length === 0) return '<p>Niciun produs</p>';

    const itemsHtml = items.map(item => `
      <div style="border: 1px solid #ddd; padding: 10px; margin: 10px 0; border-radius: 4px;">
        <strong>${item.title || item.product_title}</strong><br>
        <span>Cantitate: ${item.quantity}</span><br>
        <span>Preț: ${(item.price * item.quantity).toFixed(2)}</span>
      </div>
    `).join('');

    return itemsHtml;
  }

  async sendRecoveryEmail1(shopId, cart) {
    const templates = await EmailTemplate.findByShopId(shopId);
    const template = templates.find(t => t.delay_hours === 1 && t.enabled);

    if (!template) {
      console.log('No template found for email 1');
      return null;
    }

    const shop = await this.getShopInfo(shopId);
    const personalized = this.personalizeTemplate(template, cart, shop.shop_domain);

    const result = await this.sendEmail(cart.customer_email, personalized.subject, personalized.body);

    if (result.success) {
      await Cart.update(cart.cart_id, {
        email_1_sent: 1,
        email_1_sent_at: new Date().toISOString()
      });
      await this.logEmail(cart.id, template.id, 'sent');
    } else {
      await this.logEmail(cart.id, template.id, 'failed', result.error);
    }

    return result;
  }

  async sendRecoveryEmail2(shopId, cart) {
    const templates = await EmailTemplate.findByShopId(shopId);
    const template = templates.find(t => t.delay_hours === 24 && t.enabled);

    if (!template) {
      console.log('No template found for email 2');
      return null;
    }

    const shop = await this.getShopInfo(shopId);
    const personalized = this.personalizeTemplate(template, cart, shop.shop_domain);

    const result = await this.sendEmail(cart.customer_email, personalized.subject, personalized.body);

    if (result.success) {
      await Cart.update(cart.cart_id, {
        email_2_sent: 1,
        email_2_sent_at: new Date().toISOString()
      });
      await this.logEmail(cart.id, template.id, 'sent');
    } else {
      await this.logEmail(cart.id, template.id, 'failed', result.error);
    }

    return result;
  }

  async sendRecoveryEmail3(shopId, cart) {
    const templates = await EmailTemplate.findByShopId(shopId);
    const template = templates.find(t => t.delay_hours === 72 && t.enabled);

    if (!template) {
      console.log('No template found for email 3');
      return null;
    }

    const shop = await this.getShopInfo(shopId);
    const personalized = this.personalizeTemplate(template, cart, shop.shop_domain);

    const result = await this.sendEmail(cart.customer_email, personalized.subject, personalized.body);

    if (result.success) {
      await Cart.update(cart.cart_id, {
        email_3_sent: 1,
        email_3_sent_at: new Date().toISOString()
      });
      await this.logEmail(cart.id, template.id, 'sent');
    } else {
      await this.logEmail(cart.id, template.id, 'failed', result.error);
    }

    return result;
  }

  async logEmail(cartId, templateId, status, errorMessage = null) {
    const db = require('../config/database');
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO email_logs (cart_id, template_id, status, error_message)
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

module.exports = new EmailService();
