const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = parseInt(process.env.SMTP_PORT) || 587;
    const smtpSecure = process.env.SMTP_SECURE === 'true';
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const emailFrom = process.env.EMAIL_FROM || smtpUser;

    if (smtpUser && smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });
      console.log('Email transporter initialized');
    } else {
      console.warn('Email credentials not configured. Email sending disabled.');
    }
  }

  async sendEmail(to, subject, html, text) {
    if (!this.transporter) {
      console.warn('Email transporter not configured');
      return { success: false, error: 'Email not configured' };
    }

    try {
      const info = await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
        html
      });

      console.log('Email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }

  static personalizeTemplate(template, cartData, shopDomain) {
    let content = template.body || template.message || '';
    
    const customerName = cartData.customer_name || cartData.customer?.first_name || 'there';
    const totalPrice = cartData.total_price || 0;
    const currency = cartData.currency || 'USD';
    const recoveryUrl = cartData.recovery_url || `https://${shopDomain}/cart/${cartData.token}`;
    
    // Format cart items
    let cartItemsText = '';
    if (cartData.cart_data?.line_items && Array.isArray(cartData.cart_data.line_items)) {
      cartItemsText = cartData.cart_data.line_items.map(item => {
        return `- ${item.title} (x${item.quantity}) - $${item.price}`;
      }).join('\n');
    } else if (cartData.line_items && Array.isArray(cartData.line_items)) {
      cartItemsText = cartData.line_items.map(item => {
        return `- ${item.title} (x${item.quantity}) - $${item.price}`;
      }).join('\n');
    }

    // Replace placeholders
    content = content.replace(/{{customer_name}}/g, customerName);
    content = content.replace(/{{total_price}}/g, totalPrice.toFixed(2));
    content = content.replace(/{{currency}}/g, currency);
    content = content.replace(/{{recovery_url}}/g, recoveryUrl);
    content = content.replace(/{{cart_items}}/g, cartItemsText);
    content = content.replace(/{{shop_domain}}/g, shopDomain);

    return content;
  }

  static convertMarkdownToHtml(markdown) {
    if (!markdown) return '';
    
    // Simple markdown conversion
    let html = markdown
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>')
      .replace(/\n/g, '<br>');
    
    return html;
  }
}

module.exports = new EmailService();
