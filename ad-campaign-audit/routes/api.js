const express = require('express');
const router = express.Router();
const googleAdsService = require('../services/googleAdsService');
const metaAdsService = require('../services/metaAdsService');
const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');
const fs = require('fs');

// Get all campaigns data (JSON)
router.get('/campaigns', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];
    
    const formattedCampaigns = allCampaigns.map(campaign => ({
      platform: campaign.platform,
      campaign_id: campaign.campaign_id,
      name: campaign.name,
      status: campaign.status,
      budget: campaign.budget,
      impressions: campaign.impressions,
      clicks: campaign.clicks,
      cost: campaign.cost,
      conversions: campaign.conversions,
      conversion_value: campaign.conversion_value,
      ctr: campaign.ctr,
      roas: campaign.cost > 0 ? (campaign.conversion_value / campaign.cost).toFixed(2) : '0.00',
      cpc: campaign.clicks > 0 ? (campaign.cost / campaign.clicks).toFixed(2) : '0.00'
    }));

    res.json({ success: true, data: formattedCampaigns });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch campaigns' });
  }
});

// Export campaigns to CSV
router.get('/export/csv', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];

    // Create exports directory if it doesn't exist
    const exportsDir = path.join(__dirname, '../exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `campaigns-export-${timestamp}.csv`;
    const outputPath = path.join(exportsDir, filename);

    const csvWriter = createObjectCsvWriter({
      path: outputPath,
      header: [
        { id: 'platform', title: 'Platform' },
        { id: 'campaign_id', title: 'Campaign ID' },
        { id: 'name', title: 'Campaign Name' },
        { id: 'status', title: 'Status' },
        { id: 'budget', title: 'Budget' },
        { id: 'impressions', title: 'Impressions' },
        { id: 'clicks', title: 'Clicks' },
        { id: 'cost', title: 'Cost ($)' },
        { id: 'conversions', title: 'Conversions' },
        { id: 'conversion_value', title: 'Conversion Value ($)' },
        { id: 'ctr', title: 'CTR' },
        { id: 'roas', title: 'ROAS' },
        { id: 'cpc', title: 'CPC ($)' }
      ]
    });

    const records = allCampaigns.map(campaign => ({
      platform: campaign.platform,
      campaign_id: campaign.campaign_id,
      name: campaign.name,
      status: campaign.status,
      budget: campaign.budget,
      impressions: campaign.impressions,
      clicks: campaign.clicks,
      cost: campaign.cost.toFixed(2),
      conversions: campaign.conversions,
      conversion_value: campaign.conversion_value.toFixed(2),
      ctr: campaign.ctr.toFixed(4),
      roas: campaign.cost > 0 ? (campaign.conversion_value / campaign.cost).toFixed(2) : '0.00',
      cpc: campaign.clicks > 0 ? (campaign.cost / campaign.clicks).toFixed(2) : '0.00'
    }));

    await csvWriter.writeRecords(records);

    // Send file for download
    res.download(outputPath, filename, (err) => {
      if (err) {
        console.error('Error downloading file:', err);
        res.status(500).send('Error downloading CSV');
      }
      // Optionally delete the file after download
      // fs.unlinkSync(outputPath);
    });
  } catch (error) {
    console.error('Error exporting CSV:', error);
    res.status(500).send('Failed to export CSV');
  }
});

// Get dashboard summary
router.get('/dashboard', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];

    const summary = {
      totalCampaigns: allCampaigns.length,
      totalCost: allCampaigns.reduce((sum, c) => sum + c.cost, 0),
      totalConversions: allCampaigns.reduce((sum, c) => sum + c.conversions, 0),
      totalImpressions: allCampaigns.reduce((sum, c) => sum + c.impressions, 0),
      totalClicks: allCampaigns.reduce((sum, c) => sum + c.clicks, 0),
      avgCtr: allCampaigns.reduce((sum, c) => sum + c.ctr, 0) / allCampaigns.length,
      avgRoas: allCampaigns.reduce((sum, c) => sum + c.conversion_value, 0) / 
               allCampaigns.reduce((sum, c) => sum + c.cost, 1)
    };

    const topCampaigns = [...allCampaigns]
      .filter(c => c.cost > 0)
      .sort((a, b) => (b.conversion_value / b.cost) - (a.conversion_value / a.cost))
      .slice(0, 5)
      .map(c => ({
        ...c,
        roas: (c.conversion_value / c.cost).toFixed(2)
      }));

    res.json({ success: true, summary, topCampaigns });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard data' });
  }
});

module.exports = router;
