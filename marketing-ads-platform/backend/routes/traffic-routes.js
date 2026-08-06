const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Analyze campaign traffic (Feature 10)
router.post('/analyze/:campaignId', async (req, res) => {
  try {
    const campaign = DatabaseService.getCampaignById(req.params.campaignId);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }
    
    const { trafficData } = req.body;
    
    if (!trafficData) {
      return res.status(400).json({ success: false, error: 'Traffic data is required' });
    }
    
    // Run AI traffic quality analysis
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

// Get traffic analysis history
router.get('/history/:campaignId', (req, res) => {
  try {
    const analyses = DatabaseService.getTrafficAnalysisByCampaignId(req.params.campaignId);
    res.json({ success: true, data: analyses });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get synthetic traffic summary
router.get('/summary', (req, res) => {
  try {
    // Get all campaigns for user
    const campaigns = DatabaseService.getCampaignsByUserId(req.session.userId);
    
    // Get latest traffic analysis for each campaign
    const summaries = campaigns.map(campaign => {
      const analyses = DatabaseService.getTrafficAnalysisByCampaignId(campaign.id);
      const latest = analyses[0];
      
      return {
        campaignId: campaign.id,
        campaignName: campaign.name,
        platform: campaign.platform,
        botTrafficPercentage: latest ? latest.bot_traffic_percentage : 0,
        aiAgentTrafficPercentage: latest ? latest.ai_agent_traffic_percentage : 0,
        riskScore: latest ? JSON.parse(latest.analysis_data || '{}').riskScore : 0
      };
    });
    
    res.json({ success: true, data: summaries });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
