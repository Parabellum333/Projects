const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');
const AIService = require('../services/aiService');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { requireAuth } = require('./dashboard');

// Analytics dashboard
router.get('/', requireAuth, async (req, res) => {
  try {
    const instagramService = new InstagramService(req.session.user.access_token);
    
    // Get insights
    const metrics = ['impressions', 'reach', 'profile_views', 'website_clicks'];
    const insights = await instagramService.getAccountInsights(
      req.session.user.instagram_id,
      metrics,
      'day'
    );

    // Get follower snapshots for chart
    const snapshots = db.prepare(`
      SELECT * FROM follower_snapshots 
      WHERE user_id = ? 
      ORDER BY snapshot_date DESC 
      LIMIT 30
    `).all(req.session.user.id);

    // Get recent reports
    const reports = db.prepare(`
      SELECT * FROM analytics_reports 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT 10
    `).all(req.session.user.id);

    res.render('pages/analytics/index', {
      title: 'Analytics',
      insights: insights?.data || [],
      snapshots,
      reports
    });
  } catch (error) {
    console.error('Analytics error:', error.message);
    res.render('pages/analytics/index', {
      title: 'Analytics',
      insights: [],
      snapshots: [],
      reports: [],
      error: 'Failed to load analytics'
    });
  }
});

// Generate AI insights
router.post('/insights', requireAuth, async (req, res) => {
  try {
    const { period } = req.body;
    
    const instagramService = new InstagramService(req.session.user.access_token);
    const metrics = ['impressions', 'reach', 'engagement', 'follower_count'];
    const insightsData = await instagramService.getAccountInsights(
      req.session.user.instagram_id,
      metrics,
      period || 'day'
    );

    const aiInsights = await AIService.generateInsights(insightsData, period || 'Today');

    res.json({ success: true, insights: aiInsights });
  } catch (error) {
    console.error('Error generating insights:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate PDF report
router.post('/report/generate', requireAuth, async (req, res) => {
  try {
    const { report_type, start_date, end_date } = req.body;
    
    const instagramService = new InstagramService(req.session.user.access_token);
    
    // Gather metrics data
    const metrics = ['impressions', 'reach', 'engagement', 'follower_count', 'profile_views'];
    const insights = await instagramService.getAccountInsights(
      req.session.user.instagram_id,
      metrics,
      'day'
    );

    // Get AI insights
    const aiInsights = await AIService.generateInsights(insights, `${start_date} to ${end_date}`);

    // Create PDF
    const doc = new PDFDocument();
    const reportDir = path.join(__dirname, '..', 'public', 'uploads', 'reports');
    
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    const filename = `report_${Date.now()}.pdf`;
    const filepath = path.join(reportDir, filename);
    const stream = fs.createWriteStream(filepath);

    doc.pipe(stream);

    // PDF Content
    doc.fontSize(24).text('Instagram Analytics Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Period: ${start_date} - ${end_date}`);
    doc.text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown(2);

    // Metrics section
    doc.fontSize(16).text('Key Metrics', { underline: true });
    doc.moveDown();
    
    if (insights.data) {
      insights.data.forEach(metric => {
        doc.fontSize(12).text(`${metric.name}: ${metric.values[0]?.value || 'N/A'}`);
      });
    }

    doc.moveDown(2);

    // AI Insights section
    doc.fontSize(16).text('AI Insights', { underline: true });
    doc.moveDown();
    doc.fontSize(11).text(JSON.stringify(aiInsights, null, 2));

    doc.end();

    stream.on('finish', () => {
      // Save report to database
      const reportId = db.prepare(`
        INSERT INTO analytics_reports (user_id, report_type, start_date, end_date, metrics_data, pdf_path)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        req.session.user.id,
        report_type,
        start_date,
        end_date,
        JSON.stringify(insights),
        `/uploads/reports/${filename}`
      ).lastInsertRowid;

      res.json({ 
        success: true, 
        report_url: `/uploads/reports/${filename}`,
        report_id: reportId 
      });
    });
  } catch (error) {
    console.error('Error generating report:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download report
router.get('/report/:id/download', requireAuth, (req, res) => {
  const report = db.prepare('SELECT * FROM analytics_reports WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
  
  if (!report || !report.pdf_path) {
    req.flash('error', 'Report not found');
    return res.redirect('/analytics');
  }

  const filepath = path.join(__dirname, '..', 'public', report.pdf_path);
  
  if (!fs.existsSync(filepath)) {
    req.flash('error', 'Report file not found');
    return res.redirect('/analytics');
  }

  res.download(filepath);
});

module.exports = router;
