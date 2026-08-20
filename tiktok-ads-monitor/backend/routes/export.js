const express = require('express');
const router = express.Router();
const { createObjectCsvWriter } = require('csv-writer');
const adRepository = require('../models/adRepository');
const path = require('path');
const fs = require('fs');

// Ensure exports directory exists
const exportsDir = path.join(__dirname, '..', 'exports');
if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
}

// Export ads to CSV
router.get('/export/ads', async (req, res) => {
    try {
        const filters = {
            country: req.query.country,
            industry: req.query.industry,
            status: req.query.status
        };

        const ads = await adRepository.getAllAds(filters);

        if (ads.length === 0) {
            return res.status(404).json({ success: false, error: 'No ads found to export' });
        }

        const fileName = `ads_export_${Date.now()}.csv`;
        const filePath = path.join(exportsDir, fileName);

        const csvWriter = createObjectCsvWriter({
            path: filePath,
            header: [
                { id: 'ad_id', title: 'Ad ID' },
                { id: 'headline', title: 'Headline' },
                { id: 'text', title: 'Ad Text' },
                { id: 'cta', title: 'CTA' },
                { id: 'country', title: 'Country' },
                { id: 'industry', title: 'Industry' },
                { id: 'budget', title: 'Budget' },
                { id: 'estimated_spend', title: 'Estimated Spend' },
                { id: 'impressions', title: 'Impressions' },
                { id: 'clicks', title: 'Clicks' },
                { id: 'ctr', title: 'CTR (%)' },
                { id: 'conversions', title: 'Conversions' },
                { id: 'cost_per_conversion', title: 'Cost per Conversion' },
                { id: 'status', title: 'Status' },
                { id: 'landing_page_url', title: 'Landing Page URL' }
            ]
        });

        await csvWriter.writeRecords(ads);

        // Send file for download
        res.download(filePath, fileName, (err) => {
            if (err) {
                console.error('Error downloading file:', err);
            }
            // Optionally delete file after download
            // fs.unlinkSync(filePath);
        });
    } catch (error) {
        console.error('Error exporting ads:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Export top performing ads to CSV
router.get('/export/top-ads', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const sortBy = req.query.sortBy || 'ctr';

        const ads = await adRepository.getTopPerformingAds(limit, sortBy);

        if (ads.length === 0) {
            return res.status(404).json({ success: false, error: 'No ads found to export' });
        }

        const fileName = `top_ads_${sortBy}_${Date.now()}.csv`;
        const filePath = path.join(exportsDir, fileName);

        const csvWriter = createObjectCsvWriter({
            path: filePath,
            header: [
                { id: 'ad_id', title: 'Ad ID' },
                { id: 'headline', title: 'Headline' },
                { id: 'cta', title: 'CTA' },
                { id: 'country', title: 'Country' },
                { id: 'estimated_spend', title: 'Estimated Spend' },
                { id: 'impressions', title: 'Impressions' },
                { id: 'clicks', title: 'Clicks' },
                { id: 'ctr', title: 'CTR (%)' },
                { id: 'conversions', title: 'Conversions' }
            ]
        });

        await csvWriter.writeRecords(ads);

        res.download(filePath, fileName, (err) => {
            if (err) {
                console.error('Error downloading file:', err);
            }
        });
    } catch (error) {
        console.error('Error exporting top ads:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
