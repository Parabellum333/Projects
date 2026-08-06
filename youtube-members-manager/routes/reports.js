const express = require('express');
const router = express.Router();
const ReportService = require('../services/reportService');

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/auth/google');
};

// Generate monthly report
router.get('/monthly', isAuthenticated, async (req, res) => {
  try {
    const { year, month } = req.query;
    const currentYear = year || new Date().getFullYear();
    const currentMonth = month || new Date().getMonth() + 1;
    
    const result = await ReportService.generateMonthlyReport(
      parseInt(currentYear),
      parseInt(currentMonth)
    );
    
    if (result.success) {
      res.download(result.filePath, `raport_lunar_${currentMonth}_${currentYear}.pdf`);
    } else {
      res.status(500).json({ success: false, error: 'Failed to generate report' });
    }
  } catch (error) {
    console.error('Error generating report:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get available reports
router.get('/', isAuthenticated, async (req, res) => {
  try {
    // List reports from the reports directory
    const fs = require('fs');
    const path = require('path');
    const reportsDir = path.join(__dirname, '../reports');
    
    let reports = [];
    if (fs.existsSync(reportsDir)) {
      reports = fs.readdirSync(reportsDir)
        .filter(file => file.endsWith('.pdf'))
        .map(file => ({
          name: file,
          path: `/reports/${file}`,
          created: fs.statSync(path.join(reportsDir, file)).mtime
        }));
    }
    
    res.render('reports/index', { reports });
  } catch (error) {
    console.error('Error listing reports:', error.message);
    res.render('reports/index', { reports: [], error: 'Error loading reports' });
  }
});

module.exports = router;
