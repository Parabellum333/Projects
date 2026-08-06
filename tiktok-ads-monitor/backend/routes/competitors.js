const express = require('express');
const router = express.Router();
const adRepository = require('../models/adRepository');
const tiktokApiService = require('../services/tiktokApiService');

// Get all competitors
router.get('/competitors', async (req, res) => {
    try {
        const competitors = await adRepository.getAllCompetitors();
        res.json({ success: true, data: competitors });
    } catch (error) {
        console.error('Error fetching competitors:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Add competitor
router.post('/competitors', async (req, res) => {
    try {
        const { brand_name, tiktok_account_id, industry, country } = req.body;
        
        if (!brand_name) {
            return res.status(400).json({ success: false, error: 'Brand name is required' });
        }

        const result = await adRepository.addCompetitor({
            brand_name,
            tiktok_account_id,
            industry,
            country
        });

        res.json({ success: true, message: 'Competitor added successfully', id: result.id });
    } catch (error) {
        console.error('Error adding competitor:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get competitor ads
router.get('/competitors/:brandName/ads', async (req, res) => {
    try {
        const ads = await adRepository.getCompetitorAds(req.params.brandName);
        res.json({ success: true, data: ads });
    } catch (error) {
        console.error('Error fetching competitor ads:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Analyze competitor (fetch from TikTok API)
router.post('/competitors/:brandName/analyze', async (req, res) => {
    try {
        const { tiktok_account_id } = req.body;
        
        if (!tiktok_account_id) {
            return res.status(400).json({ success: false, error: 'TikTok account ID is required' });
        }

        // Fetch competitor ads from TikTok
        const ads = await tiktokApiService.getCompetitorAds(tiktok_account_id);
        
        // Format and store ads
        const formattedAds = ads.map(ad => tiktokApiService.formatAdData(ad));
        await adRepository.insertMultipleAds(formattedAds);

        res.json({ 
            success: true, 
            message: `Successfully analyzed ${formattedAds.length} ads from ${req.params.brandName}`,
            count: formattedAds.length
        });
    } catch (error) {
        console.error('Error analyzing competitor:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
