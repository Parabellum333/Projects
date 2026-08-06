const nodemailer = require('nodemailer');
const db = require('../models/database');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  async sendEmail(to, subject, html) {
    try {
      const info = await this.transporter.sendMail({
        from: `"TikTok Scheduler" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
      });
      
      console.log('Email sent:', info.messageId);
      return info;
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

  async sendPostScheduledNotification(userEmail, postDetails) {
    const subject = 'Postare programată cu succes';
    const html = `
      <h1>Postarea ta a fost programată</h1>
      <p>Bună,</p>
      <p>Postarea ta a fost programată cu succes pentru TikTok.</p>
      <h2>Detalii postare:</h2>
      <ul>
        <li><strong>Descriere:</strong> ${postDetails.description}</li>
        <li><strong>Hashtag-uri:</strong> ${postDetails.hashtags}</li>
        <li><strong>Data programată:</strong> ${new Date(postDetails.scheduledTime).toLocaleString('ro-RO')}</li>
      </ul>
      <p>Vei primi o notificare când postarea va fi publicată.</p>
      <p>Mulțumim că folosești TikTok Scheduler!</p>
    `;

    return this.sendEmail(userEmail, subject, html);
  }

  async sendPostPublishedNotification(userEmail, postDetails) {
    const subject = 'Postare publicată cu succes';
    const html = `
      <h1>Postarea ta a fost publicată!</h1>
      <p>Bună,</p>
      <p>Postarea ta a fost publicată cu succes pe TikTok.</p>
      <h2>Detalii postare:</h2>
      <ul>
        <li><strong>Descriere:</strong> ${postDetails.description}</li>
        <li><strong>TikTok Post ID:</strong> ${postDetails.tiktokPostId}</li>
        <li><strong>Data publicării:</strong> ${new Date().toLocaleString('ro-RO')}</li>
      </ul>
      <p>Poți verifica performanța postării în dashboard-ul tău.</p>
    `;

    return this.sendEmail(userEmail, subject, html);
  }

  async sendWeeklyReport(userEmail, reportData) {
    const subject = 'Raport săptămânal TikTok';
    const html = `
      <h1>Raport Săptămânal</h1>
      <p>Bună,</p>
      <p>Iată raportul tău săptămânal de performanță TikTok:</p>
      <h2>Statistici generale:</h2>
      <ul>
        <li><strong>Total vizualizări:</strong> ${reportData.totalViews?.toLocaleString() || 0}</li>
        <li><strong>Total like-uri:</strong> ${reportData.totalLikes?.toLocaleString() || 0}</li>
        <li><strong>Total comentarii:</strong> ${reportData.totalComments?.toLocaleString() || 0}</li>
        <li><strong>Total distribuiri:</strong> ${reportData.totalShares?.toLocaleString() || 0}</li>
        <li><strong>Rata medie de engagement:</strong> ${reportData.avgEngagementRate?.toFixed(2) || 0}%</li>
        <li><strong>Followeri:</strong> ${reportData.followersCount?.toLocaleString() || 0}</li>
      </ul>
      <h2>Postări publicate:</h2>
      <p>${reportData.postsPublished || 0} postări au fost publicate în această săptămână.</p>
      <p>Pentru mai multe detalii, accesează dashboard-ul tău.</p>
    `;

    return this.sendEmail(userEmail, subject, html);
  }

  async sendMonthlyReport(userEmail, reportData) {
    const subject = 'Raport lunar TikTok';
    const html = `
      <h1>Raport Lunar</h1>
      <p>Bună,</p>
      <p>Iată raportul tău lunar de performanță TikTok:</p>
      <h2>Statistici generale:</h2>
      <ul>
        <li><strong>Total vizualizări:</strong> ${reportData.totalViews?.toLocaleString() || 0}</li>
        <li><strong>Total like-uri:</strong> ${reportData.totalLikes?.toLocaleString() || 0}</li>
        <li><strong>Total comentarii:</strong> ${reportData.totalComments?.toLocaleString() || 0}</li>
        <li><strong>Total distribuiri:</strong> ${reportData.totalShares?.toLocaleString() || 0}</li>
        <li><strong>Rata medie de engagement:</strong> ${reportData.avgEngagementRate?.toFixed(2) || 0}%</li>
        <li><strong>Followeri:</strong> ${reportData.followersCount?.toLocaleString() || 0}</li>
      </ul>
      <h2>Cele mai bune postări:</h2>
      ${reportData.topPosts ? reportData.topPosts.map(post => `
        <p>• ${post.description} - ${post.views} vizualizări</p>
      `).join('') : ''}
      <p>Pentru mai multe detalii, descarcă raportul complet PDF din dashboard.</p>
    `;

    return this.sendEmail(userEmail, subject, html);
  }

  scheduleNotification(userId, type, message, scheduledTime) {
    const stmt = db.prepare(`
      INSERT INTO notifications (user_id, type, message, scheduled_time)
      VALUES (?, ?, ?, ?)
    `);
    
    return stmt.run(userId, type, message, scheduledTime);
  }

  getUnsentNotifications() {
    const stmt = db.prepare(`
      SELECT n.*, u.username, u.display_name
      FROM notifications n
      JOIN users u ON n.user_id = u.id
      WHERE n.sent = FALSE AND n.scheduled_time <= ?
      ORDER BY n.scheduled_time ASC
    `);
    
    return stmt.all(new Date().toISOString());
  }

  markNotificationAsSent(notificationId) {
    const stmt = db.prepare(`
      UPDATE notifications SET sent = TRUE WHERE id = ?
    `);
    
    return stmt.run(notificationId);
  }
}

module.exports = new EmailService();
