const express = require('express');
const router = express.Router();
const googleAdsService = require('../services/googleAdsService');
const metaAdsService = require('../services/metaAdsService');
const db = require('../database/db');

// Get all campaigns from both platforms
router.get('/', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];

    // Calculate metrics for each campaign
    const campaignsWithMetrics = allCampaigns.map(campaign => ({
      ...campaign,
      roas: campaign.cost > 0 ? (campaign.conversion_value / campaign.cost).toFixed(2) : '0.00',
      ctr_percent: (campaign.ctr * 100).toFixed(2),
      cpc: campaign.clicks > 0 ? (campaign.cost / campaign.clicks).toFixed(2) : '0.00'
    }));

    res.render('campaigns/index', {
      title: 'Campaign Dashboard',
      campaigns: campaignsWithMetrics,
      totalCampaigns: campaignsWithMetrics.length,
      totalCost: campaignsWithMetrics.reduce((sum, c) => sum + c.cost, 0).toFixed(2),
      totalConversions: campaignsWithMetrics.reduce((sum, c) => sum + c.conversions, 0),
      avgRoas: calculateAvgROAS(campaignsWithMetrics).toFixed(2),
      avgCtr: (campaignsWithMetrics.reduce((sum, c) => sum + c.ctr, 0) / campaignsWithMetrics.length * 100).toFixed(2)
    });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.render('campaigns/index', {
      title: 'Campaign Dashboard',
      campaigns: [],
      error: 'Failed to load campaigns'
    });
  }
});

// Filter by platform
router.get('/platform/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    let campaigns = [];

    if (platform === 'google') {
      campaigns = await googleAdsService.getCampaigns();
    } else if (platform === 'meta') {
      campaigns = await metaAdsService.getCampaigns();
    }

    const campaignsWithMetrics = campaigns.map(campaign => ({
      ...campaign,
      roas: campaign.cost > 0 ? (campaign.conversion_value / campaign.cost).toFixed(2) : '0.00',
      ctr_percent: (campaign.ctr * 100).toFixed(2),
      cpc: campaign.clicks > 0 ? (campaign.cost / campaign.clicks).toFixed(2) : '0.00'
    }));

    res.render('campaigns/index', {
      title: `${platform.toUpperCase()} Campaigns`,
      campaigns: campaignsWithMetrics,
      filterPlatform: platform,
      totalCampaigns: campaignsWithMetrics.length,
      totalCost: campaignsWithMetrics.reduce((sum, c) => sum + c.cost, 0).toFixed(2),
      totalConversions: campaignsWithMetrics.reduce((sum, c) => sum + c.conversions, 0),
      avgRoas: calculateAvgROAS(campaignsWithMetrics).toFixed(2),
      avgCtr: (campaignsWithMetrics.reduce((sum, c) => sum + c.ctr, 0) / campaignsWithMetrics.length * 100).toFixed(2)
    });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

// Campaign details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];
    const campaign = allCampaigns.find(c => c.campaign_id === id);

    if (!campaign) {
      return res.status(404).render('error', { message: 'Campaign not found' });
    }

    const campaignWithMetrics = {
      ...campaign,
      roas: campaign.cost > 0 ? (campaign.conversion_value / campaign.cost).toFixed(2) : '0.00',
      ctr_percent: (campaign.ctr * 100).toFixed(2),
      cpc: campaign.clicks > 0 ? (campaign.cost / campaign.clicks).toFixed(2) : '0.00',
      cpa: campaign.conversions > 0 ? (campaign.cost / campaign.conversions).toFixed(2) : '0.00'
    };

    res.render('campaigns/detail', {
      title: campaign.name,
      campaign: campaignWithMetrics
    });
  } catch (error) {
    console.error('Error fetching campaign details:', error);
    res.status(500).render('error', { message: 'Failed to load campaign details' });
  }
});

// Helper function to calculate average ROAS
function calculateAvgROAS(campaigns) {
  const validCampaigns = campaigns.filter(c => c.cost > 0);
  if (validCampaigns.length === 0) return 0;
  
  const totalValue = validCampaigns.reduce((sum, c) => sum + c.conversion_value, 0);
  const totalCost = validCampaigns.reduce((sum, c) => sum + c.cost, 0);
  
  return totalCost > 0 ? (totalValue / totalCost) : 0;
}

module.exports = router;
