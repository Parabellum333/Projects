const express = require('express');
const router = express.Router();
const googleAdsService = require('../services/googleAdsService');
const metaAdsService = require('../services/metaAdsService');
const reportService = require('../services/reportService');
const path = require('path');
const fs = require('fs');

// Generate and download PDF report
router.get('/generate-pdf', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];

    // Create reports directory if it doesn't exist
    const reportsDir = path.join(__dirname, '../reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `audit-report-${timestamp}.pdf`;
    const outputPath = path.join(reportsDir, filename);

    await reportService.generatePDFReport(allCampaigns, outputPath);

    // Send file for download
    res.download(outputPath, filename, (err) => {
      if (err) {
        console.error('Error downloading file:', err);
        res.status(500).send('Error downloading report');
      }
      // Optionally delete the file after download
      // fs.unlinkSync(outputPath);
    });
  } catch (error) {
    console.error('Error generating PDF report:', error);
    res.status(500).send('Failed to generate report');
  }
});

// View report page
router.get('/', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];
    const summary = reportService.calculateSummary(allCampaigns);
    const recommendations = reportService.generateRecommendations(allCampaigns, summary);
    const topCampaigns = reportService.getTopCampaigns(allCampaigns, 10);

    res.render('reports/index', {
      title: 'Audit Reports',
      summary,
      recommendations,
      topCampaigns,
      totalCampaigns: allCampaigns.length
    });
  } catch (error) {
    console.error('Error loading reports:', error);
    res.render('reports/index', {
      title: 'Audit Reports',
      error: 'Failed to load report data'
    });
  }
});

// Get recommendations only (for AJAX)
router.get('/recommendations', async (req, res) => {
  try {
    const [googleCampaigns, metaCampaigns] = await Promise.all([
      googleAdsService.getCampaigns(),
      metaAdsService.getCampaigns()
    ]);

    const allCampaigns = [...googleCampaigns, ...metaCampaigns];
    const summary = reportService.calculateSummary(allCampaigns);
    const recommendations = reportService.generateRecommendations(allCampaigns, summary);

    res.json({ success: true, recommendations, summary });
  } catch (error) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

module.exports = router;
