const express = require('express');
require('dotenv').config();

const adsRouter = require('./routes/ads');
const dashboardRouter = require('./routes/dashboard');
const competitorsRouter = require('./routes/competitors');
const exportRouter = require('./routes/export');

const router = express.Router();

// Use API routes
router.use('/api', adsRouter);
router.use('/api', dashboardRouter);
router.use('/api', competitorsRouter);
router.use('/api', exportRouter);

// Home route
router.get('/', (req, res) => {
    res.render('pages/index', { title: 'TikTok Ads Monitor' });
});

// Dashboard page
router.get('/dashboard', async (req, res) => {
    try {
        res.render('pages/dashboard', { 
            title: 'Dashboard - TikTok Ads Monitor',
            activePage: 'dashboard'
        });
    } catch (error) {
        console.error('Error loading dashboard:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load dashboard'
        });
    }
});

// Ads page with filters
router.get('/ads', async (req, res) => {
    try {
        res.render('pages/ads', { 
            title: 'All Ads - TikTok Ads Monitor',
            activePage: 'ads',
            filters: req.query
        });
    } catch (error) {
        console.error('Error loading ads page:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load ads'
        });
    }
});

// Top ads page
router.get('/top-ads', async (req, res) => {
    try {
        res.render('pages/top-ads', { 
            title: 'Top Performing Ads - TikTok Ads Monitor',
            activePage: 'top-ads'
        });
    } catch (error) {
        console.error('Error loading top ads page:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load top ads'
        });
    }
});

// Competitors page
router.get('/competitors', async (req, res) => {
    try {
        res.render('pages/competitors', { 
            title: 'Competitor Analysis - TikTok Ads Monitor',
            activePage: 'competitors'
        });
    } catch (error) {
        console.error('Error loading competitors page:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load competitors'
        });
    }
});

// Competitor detail page
router.get('/competitors/:brandName', async (req, res) => {
    try {
        res.render('pages/competitor-detail', { 
            title: `${req.params.brandName} - TikTok Ads Monitor`,
            activePage: 'competitors',
            brandName: req.params.brandName
        });
    } catch (error) {
        console.error('Error loading competitor detail:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load competitor details'
        });
    }
});

// Export page
router.get('/export', async (req, res) => {
    try {
        res.render('pages/export', { 
            title: 'Export Data - TikTok Ads Monitor',
            activePage: 'export'
        });
    } catch (error) {
        console.error('Error loading export page:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load export page'
        });
    }
});

// Settings page
router.get('/settings', async (req, res) => {
    try {
        res.render('pages/settings', { 
            title: 'Settings - TikTok Ads Monitor',
            activePage: 'settings'
        });
    } catch (error) {
        console.error('Error loading settings page:', error);
        res.status(500).render('pages/error', { 
            title: 'Error',
            message: 'Failed to load settings'
        });
    }
});

module.exports = router;
