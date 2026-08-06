const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  async sendWelcomeEmail(memberEmail, memberName) {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: memberEmail,
      subject: 'Bun venit în comunitatea noastră!',
      html: `
        <h1>Bun venit, ${memberName}!</h1>
        <p>Mulțumim că ai devenit membru al canalului nostru YouTube.</p>
        <p>Acum ai acces la conținut exclusiv și beneficii speciale.</p>
        <p>Nu ezita să ne contactezi dacă ai întrebări!</p>
        <p>Cu dragoste,</p>
        <p>Echipa canalului</p>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Welcome email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending welcome email:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendScheduledEmail(memberEmail, memberName, messageContent, subject) {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: memberEmail,
      subject: subject || 'Mesaj special pentru tine',
      html: `
        <h1>Bună, ${memberName}!</h1>
        <p>${messageContent}</p>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Scheduled email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending scheduled email:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendBirthdayEmail(memberEmail, memberName) {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: memberEmail,
      subject: 'La mulți ani! 🎉',
      html: `
        <h1>La mulți ani, ${memberName}! 🎂</h1>
        <p>Îți dorim o zi minunată plină de bucurii!</p>
        <p>Mulțumim că ești alături de noi!</p>
        <p>Cu dragoste,</p>
        <p>Echipa canalului</p>
      `
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Birthday email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending birthday email:', error.message);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
