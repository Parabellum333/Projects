const express = require('express');
const router = express.Router();
const postService = require('../services/postService');

// Authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/');
};

// Export page
router.get('/', isAuthenticated, (req, res) => {
  res.render('pages/export', {
    title: 'Export Date',
    user: req.user
  });
});

// Export analytics to CSV
router.get('/analytics.csv', isAuthenticated, (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    
    const analytics = postService.getUserAnalytics(userId, startDate, endDate);
    const dailyAnalytics = postService.getDailyAnalytics(userId, 30);
    
    // Create CSV content
    let csv = 'Data,Vizualizari,Like-uri,Comentarii,Distribuiri,Rata Engagement\n';
    
    dailyAnalytics.forEach(row => {
      csv += `${row.date},${row.views || 0},${row.likes || 0},${row.comments || 0},${row.shares || 0},${(row.engagement_rate || 0).toFixed(2)}%\n`;
    });
    
    // Add summary
    csv += `\nSUMAR (${startDate} - ${endDate})\n`;
    csv += `Total Vizualizari,${analytics?.total_views || 0}\n`;
    csv += `Total Like-uri,${analytics?.total_likes || 0}\n`;
    csv += `Total Comentarii,${analytics?.total_comments || 0}\n`;
    csv += `Total Distribuiri,${analytics?.total_shares || 0}\n`;
    csv += `Rata Medie Engagement,${(analytics?.avg_engagement_rate || 0).toFixed(2)}%\n`;
    csv += `Followeri Max,${analytics?.max_followers || 0}\n`;
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=analytics_export.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export posts to CSV
router.get('/posts.csv', isAuthenticated, (req, res) => {
  try {
    const userId = req.user.id;
    const posts = postService.getAllPosts(userId);
    
    // Create CSV content
    let csv = 'ID,Descriere,Hashtag-uri,Data Programata,Status,TikTok Post ID,Data Crearii\n';
    
    posts.forEach(post => {
      const description = (post.description || '').replace(/"/g, '""');
      const hashtags = (post.hashtags || '').replace(/"/g, '""');
      csv += `"${post.id}","${description}","${hashtags}",${post.scheduled_time},${post.status},${post.tiktok_post_id || ''},${post.created_at}\n`;
    });
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=posts_export.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export all data to CSV (zip would be better but keeping it simple)
router.get('/all.zip', isAuthenticated, (req, res) => {
  res.status(501).json({ 
    success: false, 
    error: 'Funcționalitate în dezvoltare. Te rog descarcă rapoartele individuale.' 
  });
});

module.exports = router;
