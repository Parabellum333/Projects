const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const db = require('../models/database');

class ReportService {
  generateWeeklyReport(userId, startDate, endDate) {
    return new Promise((resolve, reject) => {
      const analytics = db.prepare(`
        SELECT 
          SUM(views) as total_views,
          SUM(likes) as total_likes,
          SUM(comments) as total_comments,
          SUM(shares) as total_shares,
          AVG(engagement_rate) as avg_engagement_rate,
          MAX(followers_count) as max_followers
        FROM analytics
        WHERE user_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
      `).get(userId, startDate, endDate);

      const posts = db.prepare(`
        SELECT * FROM posts
        WHERE user_id = ? AND DATE(scheduled_time) BETWEEN ? AND ?
        ORDER BY scheduled_time DESC
      `).all(userId, startDate, endDate);

      const doc = new PDFDocument({ margin: 50 });
      const filePath = path.join(__dirname, '../../data/reports', `weekly_report_${userId}_${Date.now()}.pdf`);
      
      // Ensure reports directory exists
      const reportsDir = path.dirname(filePath);
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir, { recursive: true });
      }

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(24).text('Raport Săptămânal TikTok', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`Perioada: ${startDate} - ${endDate}`, { align: 'center' });
      doc.moveDown(2);

      // Statistics
      doc.fontSize(18).text('Statistici Generale:', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      doc.text(`Total Vizualizări: ${analytics.total_views || 0}`);
      doc.text(`Total Like-uri: ${analytics.total_likes || 0}`);
      doc.text(`Total Comentarii: ${analytics.total_comments || 0}`);
      doc.text(`Total Distribuiri: ${analytics.total_shares || 0}`);
      doc.text(`Rata Medie de Engagement: ${(analytics.avg_engagement_rate || 0).toFixed(2)}%`);
      doc.text(`Followeri: ${analytics.max_followers || 0}`);
      doc.moveDown(2);

      // Posts
      doc.fontSize(18).text('Postări Publicate:', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      
      posts.forEach((post, index) => {
        doc.text(`${index + 1}. ${post.description || 'Fără descriere'}`);
        doc.text(`   Data: ${new Date(post.scheduled_time).toLocaleDateString('ro-RO')}`);
        doc.text(`   Status: ${post.status}`);
        if (post.tiktok_post_id) {
          doc.text(`   TikTok ID: ${post.tiktok_post_id}`);
        }
        doc.moveDown();
      });

      doc.end();

      stream.on('finish', () => {
        // Save report to database
        const stmt = db.prepare(`
          INSERT INTO reports (user_id, report_type, period_start, period_end, file_path)
          VALUES (?, 'weekly', ?, ?, ?)
        `);
        stmt.run(userId, startDate, endDate, filePath);
        
        resolve({ filePath, analytics, posts });
      });

      stream.on('error', reject);
    });
  }

  generateMonthlyReport(userId, startDate, endDate) {
    return new Promise((resolve, reject) => {
      const analytics = db.prepare(`
        SELECT 
          SUM(views) as total_views,
          SUM(likes) as total_likes,
          SUM(comments) as total_comments,
          SUM(shares) as total_shares,
          AVG(engagement_rate) as avg_engagement_rate,
          MAX(followers_count) as max_followers
        FROM analytics
        WHERE user_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
      `).get(userId, startDate, endDate);

      const topPosts = db.prepare(`
        SELECT p.*, a.views, a.likes, a.comments, a.shares
        FROM posts p
        JOIN analytics a ON p.id = a.post_id
        WHERE p.user_id = ? AND DATE(p.scheduled_time) BETWEEN ? AND ?
        ORDER BY a.views DESC
        LIMIT 10
      `).all(userId, startDate, endDate);

      const allPosts = db.prepare(`
        SELECT * FROM posts
        WHERE user_id = ? AND DATE(scheduled_time) BETWEEN ? AND ?
        ORDER BY scheduled_time DESC
      `).all(userId, startDate, endDate);

      const doc = new PDFDocument({ margin: 50 });
      const filePath = path.join(__dirname, '../../data/reports', `monthly_report_${userId}_${Date.now()}.pdf`);
      
      const reportsDir = path.dirname(filePath);
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir, { recursive: true });
      }

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(24).text('Raport Lunar TikTok', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`Perioada: ${startDate} - ${endDate}`, { align: 'center' });
      doc.moveDown(2);

      // Statistics
      doc.fontSize(18).text('Statistici Generale:', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      doc.text(`Total Vizualizări: ${analytics.total_views || 0}`);
      doc.text(`Total Like-uri: ${analytics.total_likes || 0}`);
      doc.text(`Total Comentarii: ${analytics.total_comments || 0}`);
      doc.text(`Total Distribuiri: ${analytics.total_shares || 0}`);
      doc.text(`Rata Medie de Engagement: ${(analytics.avg_engagement_rate || 0).toFixed(2)}%`);
      doc.text(`Followeri: ${analytics.max_followers || 0}`);
      doc.moveDown(2);

      // Top Posts
      doc.fontSize(18).text('Top 10 Postări:', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      
      topPosts.forEach((post, index) => {
        doc.text(`${index + 1}. ${post.description || 'Fără descriere'}`);
        doc.text(`   Vizualizări: ${post.views || 0}`);
        doc.text(`   Like-uri: ${post.likes || 0}`);
        doc.text(`   Comentarii: ${post.comments || 0}`);
        doc.text(`   Distribuiri: ${post.shares || 0}`);
        doc.moveDown();
      });

      // All Posts Summary
      doc.addPage();
      doc.fontSize(18).text('Toate Postările:', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      
      allPosts.forEach((post, index) => {
        doc.text(`${index + 1}. ${post.description || 'Fără descriere'}`);
        doc.text(`   Data: ${new Date(post.scheduled_time).toLocaleDateString('ro-RO')}`);
        doc.text(`   Status: ${post.status}`);
        doc.moveDown();
      });

      doc.end();

      stream.on('finish', () => {
        const stmt = db.prepare(`
          INSERT INTO reports (user_id, report_type, period_start, period_end, file_path)
          VALUES (?, 'monthly', ?, ?, ?)
        `);
        stmt.run(userId, startDate, endDate, filePath);
        
        resolve({ filePath, analytics, topPosts, postsCount: allPosts.length });
      });

      stream.on('error', reject);
    });
  }

  getUserReports(userId) {
    const stmt = db.prepare(`
      SELECT * FROM reports
      WHERE user_id = ?
      ORDER BY generated_at DESC
    `);
    
    return stmt.all(userId);
  }

  getReportById(reportId, userId) {
    const stmt = db.prepare(`
      SELECT * FROM reports
      WHERE id = ? AND user_id = ?
    `);
    
    return stmt.get(reportId, userId);
  }
}

module.exports = new ReportService();
