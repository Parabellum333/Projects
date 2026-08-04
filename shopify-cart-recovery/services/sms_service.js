const twilio = require('twilio');

class SMSService {
  constructor() {
    this.client = null;
    this.initializeClient();
  }

  initializeClient() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

    if (accountSid && authToken && twilioPhoneNumber) {
      this.client = twilio(accountSid, authToken);
      this.twilioPhoneNumber = twilioPhoneNumber;
      console.log('SMS service initialized');
    } else {
      console.warn('Twilio credentials not configured. SMS sending disabled.');
    }
  }

  async sendSMS(to, message) {
    if (!this.client) {
      console.warn('SMS client not configured');
      return { success: false, error: 'SMS not configured' };
    }

    try {
      const sms = await this.client.messages.create({
        body: message,
        from: this.twilioPhoneNumber,
        to: to
      });

      console.log('SMS sent:', sms.sid);
      return { success: true, sid: sms.sid };
    } catch (error) {
      console.error('Error sending SMS:', error);
      return { success: false, error: error.message };
    }
  }

  static personalizeTemplate(template, cartData, shopDomain) {
    let content = template.message || template.body || '';
    
    const customerName = cartData.customer_name || cartData.customer?.first_name || 'there';
    const recoveryUrl = cartData.recovery_url || `https://${shopDomain}/cart/${cartData.token}`;
    
    // Replace placeholders
    content = content.replace(/{{customer_name}}/g, customerName);
    content = content.replace(/{{recovery_url}}/g, recoveryUrl);
    content = content.replace(/{{shop_domain}}/g, shopDomain);

    return content;
  }
}

module.exports = new SMSService();
