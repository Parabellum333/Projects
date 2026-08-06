const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Get all campaigns
router.get('/', (req, res) => {
  try {
    const campaigns = DatabaseService.getCampaignsByUserId(req.session.userId);
    res.json({ success: true, data: campaigns });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get single campaign
router.get('/:id', (req, res) => {
  try {
    const campaign = DatabaseService.getCampaignById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }
    
    // Parse JSON fields
    if (campaign.targeting) {
      campaign.targeting = JSON.parse(campaign.targeting);
    }
    if (campaign.performance_data) {
      campaign.performance_data = JSON.parse(campaign.performance_data);
    }
    
    res.json({ success: true, data: campaign });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create campaign
router.post('/', (req, res) => {
  try {
    const { name, platform, brandId, budget, startDate, endDate, objective, targeting } = req.body;
    
    if (!name || !platform) {
      return res.status(400).json({ success: false, error: 'Name and platform are required' });
    }
    
    const result = DatabaseService.createCampaign(req.session.userId, {
      name,
      platform,
      brandId,
      budget,
      startDate,
      endDate,
      objective,
      targeting
    });
    
    res.status(201).json({ 
      success: true, 
      data: { id: result.lastInsertRowid, ...req.body } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update campaign
router.put('/:id', (req, res) => {
  try {
    const result = DatabaseService.updateCampaign(req.params.id, req.body);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }
    res.json({ success: true, message: 'Campaign updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Audit campaign performance (Feature 1)
router.post('/:id/audit', async (req, res) => {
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
    
    // Save audit report
    const reportData = {
      campaignId: campaign.id,
      platform: campaign.platform,
      reportType: 'performance_audit',
      findings: auditResult.data,
      recommendations: auditResult.data.recommendations
    };
    
    const report = DatabaseService.createAuditReport(req.session.userId, reportData);
    
    res.json({ 
      success: true, 
      data: {
        audit: auditResult.data,
        reportId: report.lastInsertRowid
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Analyze traffic quality (Feature 10)
router.post('/:id/analyze-traffic', async (req, res) => {
  try {
    const campaign = DatabaseService.getCampaignById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }
    
    const { trafficData } = req.body;
    
    // Run AI traffic analysis
    const analysisResult = await AIService.analyzeTrafficQuality(trafficData, campaign);
    
    if (!analysisResult.success) {
      return res.status(500).json({ success: false, error: analysisResult.error });
    }
    
    // Save traffic analysis
    DatabaseService.recordTrafficAnalysis(campaign.id, analysisResult.data);
    
    res.json({ success: true, data: analysisResult.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
