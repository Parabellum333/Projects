const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
    } else {
      console.warn('Email configuration not found. Email notifications will be disabled.');
    }
  }

  /**
   * Send email notification for scheduled post
   */
  async sendPostNotification(userEmail, postDetails) {
    if (!this.transporter) {
      console.log('Email service not configured, skipping notification');
      return false;
    }

    const mailOptions = {
      from: `"Instagram Scheduler" <${process.env.SMTP_USER}>`,
      to: userEmail,
      subject: '📸 Postarea ta a fost publicată!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Postare Publicată!</h1>
            </div>
            <div class="content">
              <p>Bună,</p>
              <p>Postarea ta programată a fost publicată cu succes pe Instagram!</p>
              ${postDetails.caption ? `<p><strong>Caption:</strong> ${postDetails.caption}</p>` : ''}
              <p><strong>Data publicării:</strong> ${new Date(postDetails.publishedAt).toLocaleString('ro-RO')}</p>
              ${postDetails.permalink ? `
                <p style="text-align: center;">
                  <a href="${postDetails.permalink}" class="button">Vezi postarea pe Instagram</a>
                </p>
              ` : ''}
            </div>
            <div class="footer">
              <p>Acest email a fost trimis de Instagram Scheduler</p>
              <p>© ${new Date().getFullYear()} Toate drepturile rezervate</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Email sent to ${userEmail} for post ${postDetails.postId}`);
      return true;
    } catch (error) {
      console.error('Error sending email:', error.message);
      return false;
    }
  }

  /**
   * Send email notification for scheduled story
   */
  async sendStoryNotification(userEmail, storyDetails) {
    if (!this.transporter) {
      console.log('Email service not configured, skipping notification');
      return false;
    }

    const mailOptions = {
      from: `"Instagram Scheduler" <${process.env.SMTP_USER}>`,
      to: userEmail,
      subject: '📱 Povestea ta a fost publicată!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #f5576c; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📱 Story Publicat!</h1>
            </div>
            <div class="content">
              <p>Bună,</p>
              <p>Povestea ta programată a fost publicată cu succes pe Instagram!</p>
              <p><strong>Data publicării:</strong> ${new Date(storyDetails.publishedAt).toLocaleString('ro-RO')}</p>
              <p style="text-align: center;">
                <a href="https://instagram.com" class="button">Deschide Instagram</a>
              </p>
            </div>
            <div class="footer">
              <p>Acest email a fost trimis de Instagram Scheduler</p>
              <p>© ${new Date().getFullYear()} Toate drepturile rezervate</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Email sent to ${userEmail} for story ${storyDetails.storyId}`);
      return true;
    } catch (error) {
      console.error('Error sending email:', error.message);
      return false;
    }
  }

  /**
   * Send reminder email for upcoming post
   */
  async sendReminderNotification(userEmail, postDetails) {
    if (!this.transporter) {
      console.log('Email service not configured, skipping notification');
      return false;
    }

    const mailOptions = {
      from: `"Instagram Scheduler" <${process.env.SMTP_USER}>`,
      to: userEmail,
      subject: '⏰ Reminder: Postare programată în curând',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%); color: #333; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Reminder</h1>
            </div>
            <div class="content">
              <p>Bună,</p>
              <p>Ai o postare programată să fie publicată în curând!</p>
              ${postDetails.caption ? `<p><strong>Caption:</strong> ${postDetails.caption}</p>` : ''}
              <p><strong>Data programată:</strong> ${new Date(postDetails.scheduledAt).toLocaleString('ro-RO')}</p>
            </div>
            <div class="footer">
              <p>Acest email a fost trimis de Instagram Scheduler</p>
              <p>© ${new Date().getFullYear()} Toate drepturile rezervate</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Reminder email sent to ${userEmail} for post ${postDetails.postId}`);
      return true;
    } catch (error) {
      console.error('Error sending reminder email:', error.message);
      return false;
    }
  }

  /**
   * Test email connection
   */
  async testConnection() {
    if (!this.transporter) {
      return { success: false, message: 'Email service not configured' };
    }

    try {
      await this.transporter.verify();
      return { success: true, message: 'Email connection successful' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = new EmailService();
