const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Get audit reports
router.get('/reports', (req, res) => {
  try {
    const reports = DatabaseService.getAuditReportsByUserId(req.session.userId);
    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Run campaign audit (Feature 1)
router.post('/campaign/:id', async (req, res) => {
  try {
    const campaign = DatabaseService.getCampaignById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }
    
    // Parse performance data
    const performanceData = campaign.performance_data ? JSON.parse(campaign.performance_data) : {};
    
    // Run AI audit
    const auditResult = await AIService.auditCampaignPerformance(performanceData, campaign.platform);
    
    if (!auditResult.success) {
      return res.status(500).json({ success: false, error: auditResult.error });
    }
    
    // Generate PDF report
    const reportsDir = process.env.PDF_REPORTS_DIR || './reports';
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    
    const pdfPath = path.join(reportsDir, `audit-${campaign.id}-${Date.now()}.pdf`);
    await AIService.generatePDFReport(auditResult.data, campaign.name, pdfPath);
    
    // Save audit report
    const reportData = {
      campaignId: campaign.id,
      platform: campaign.platform,
      reportType: 'performance_audit',
      findings: auditResult.data,
      recommendations: auditResult.data.recommendations,
      pdfPath
    };
    
    const report = DatabaseService.createAuditReport(req.session.userId, reportData);
    
    res.json({ 
      success: true, 
      data: {
        audit: auditResult.data,
        reportId: report.lastInsertRowid,
        pdfPath
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download PDF report
router.get('/reports/:id/download', (req, res) => {
  try {
    const report = DatabaseService.getAuditReportsByUserId(req.session.userId)
      .find(r => r.id == req.params.id);
    
    if (!report || !report.pdf_path) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }
    
    if (!fs.existsSync(report.pdf_path)) {
      return res.status(404).json({ success: false, error: 'PDF file not found' });
    }
    
    res.download(report.pdf_path, `audit-report-${report.id}.pdf`);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
