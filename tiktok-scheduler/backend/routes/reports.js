const express = require('express');
const router = express.Router();
const reportService = require('../services/reportService');
const postService = require('../services/postService');
const emailService = require('../services/emailService');
const path = require('path');
const fs = require('fs');

// Authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/');
};

// Reports page
router.get('/', isAuthenticated, (req, res) => {
  const reports = reportService.getUserReports(req.user.id);
  res.render('pages/reports', {
    title: 'Rapoarte',
    user: req.user,
    reports
  });
});

// Generate weekly report
router.post('/weekly', isAuthenticated, async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    const report = await reportService.generateWeeklyReport(
      req.user.id,
      startDate,
      endDate
    );

    res.json({ success: true, filePath: report.filePath });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate monthly report
router.post('/monthly', isAuthenticated, async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    const report = await reportService.generateMonthlyReport(
      req.user.id,
      startDate,
      endDate
    );

    res.json({ success: true, filePath: report.filePath });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download report
router.get('/download/:id', isAuthenticated, (req, res) => {
  try {
    const report = reportService.getReportById(req.params.id, req.user.id);
    
    if (!report || !report.file_path) {
      return res.status(404).json({ success: false, error: 'Raportul nu există' });
    }

    const fileName = path.basename(report.file_path);
    res.download(report.file_path, fileName);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Send weekly report via email
router.post('/email/weekly', isAuthenticated, async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    const analytics = postService.getUserAnalytics(req.user.id, startDate, endDate);
    const posts = postService.getAllPosts(req.user.id);
    const postsPublished = posts.filter(p => 
      p.status === 'published' && 
      new Date(p.scheduled_time) >= new Date(startDate) && 
      new Date(p.scheduled_time) <= new Date(endDate)
    ).length;

    await emailService.sendWeeklyReport(req.user.email, {
      totalViews: analytics?.total_views || 0,
      totalLikes: analytics?.total_likes || 0,
      totalComments: analytics?.total_comments || 0,
      totalShares: analytics?.total_shares || 0,
      avgEngagementRate: analytics?.avg_engagement_rate || 0,
      followersCount: analytics?.max_followers || 0,
      postsPublished
    });

    res.json({ success: true, message: 'Raportul a fost trimis pe email' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Send monthly report via email
router.post('/email/monthly', isAuthenticated, async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    const analytics = postService.getUserAnalytics(req.user.id, startDate, endDate);
    const topPosts = postService.getDailyAnalytics(req.user.id, 10);

    await emailService.sendMonthlyReport(req.user.email, {
      totalViews: analytics?.total_views || 0,
      totalLikes: analytics?.total_likes || 0,
      totalComments: analytics?.total_comments || 0,
      totalShares: analytics?.total_shares || 0,
      avgEngagementRate: analytics?.avg_engagement_rate || 0,
      followersCount: analytics?.max_followers || 0,
      topPosts
    });

    res.json({ success: true, message: 'Raportul a fost trimis pe email' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
