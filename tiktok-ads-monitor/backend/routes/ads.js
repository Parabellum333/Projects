const express = require('express');
const router = express.Router();
const adRepository = require('../models/adRepository');
const tiktokApiService = require('../services/tiktokApiService');

// Get all ads with filters
router.get('/ads', async (req, res) => {
    try {
        const filters = {
            country: req.query.country,
            industry: req.query.industry,
            status: req.query.status,
            minBudget: req.query.minBudget ? parseFloat(req.query.minBudget) : undefined,
            maxBudget: req.query.maxBudget ? parseFloat(req.query.maxBudget) : undefined
        };

        const ads = await adRepository.getAllAds(filters);
        res.json({ success: true, data: ads });
    } catch (error) {
        console.error('Error fetching ads:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get single ad
router.get('/ads/:adId', async (req, res) => {
    try {
        const ad = await adRepository.getAdById(req.params.adId);
        if (!ad) {
            return res.status(404).json({ success: false, error: 'Ad not found' });
        }
        res.json({ success: true, data: ad });
    } catch (error) {
        console.error('Error fetching ad:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get top performing ads
router.get('/ads/top', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const sortBy = req.query.sortBy || 'ctr';
        
        const ads = await adRepository.getTopPerformingAds(limit, sortBy);
        res.json({ success: true, data: ads });
    } catch (error) {
        console.error('Error fetching top ads:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Sync ads from TikTok API
router.post('/ads/sync', async (req, res) => {
    try {
        const { adAccountId } = req.body;
        
        if (!adAccountId) {
            return res.status(400).json({ success: false, error: 'Ad account ID is required' });
        }

        // Fetch active ads from TikTok
        const ads = await tiktokApiService.getActiveAds(adAccountId);
        
        // Fetch metrics for these ads
        const metrics = await tiktokApiService.getAdMetrics(adAccountId);
        const metricsMap = new Map(metrics.map(m => [m.ad_id, m]));

        // Format and store ads
        const formattedAds = ads.map(ad => {
            const adMetrics = metricsMap.get(ad.id) || {};
            return tiktokApiService.formatAdData(ad, adMetrics);
        });

        await adRepository.insertMultipleAds(formattedAds);

        res.json({ 
            success: true, 
            message: `Successfully synced ${formattedAds.length} ads`,
            count: formattedAds.length
        });
    } catch (error) {
        console.error('Error syncing ads:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete ad
router.delete('/ads/:adId', async (req, res) => {
    try {
        const result = await adRepository.deleteAd(req.params.adId);
        if (result.changes === 0) {
            return res.status(404).json({ success: false, error: 'Ad not found' });
        }
        res.json({ success: true, message: 'Ad deleted successfully' });
    } catch (error) {
        console.error('Error deleting ad:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
