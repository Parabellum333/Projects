const express = require('express');
const router = express.Router();
const adRepository = require('../models/adRepository');

// Get dashboard statistics
router.get('/dashboard/stats', async (req, res) => {
    try {
        const stats = await adRepository.getDashboardStats();
        res.json({ success: true, data: stats });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get performance trends
router.get('/dashboard/trends', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const trends = await adRepository.getPerformanceTrends(days);
        res.json({ success: true, data: trends });
    } catch (error) {
        console.error('Error fetching trends:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
