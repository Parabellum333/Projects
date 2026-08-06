const express = require('express');
const { getDatabase } = require('../models/database');
const router = express.Router();

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
    if (req.user) {
        return next();
    }
    res.redirect('/auth/youtube');
}

// Admin dashboard
router.get('/dashboard', isAuthenticated, async (req, res) => {
    try {
        const db = getDatabase();
        
        // Get all stats
        const stats = db.prepare('SELECT * FROM admin_stats').all();
        
        // Get recent searches
        const recentSearches = db.prepare(`
            SELECT * FROM search_history 
            ORDER BY created_at DESC 
            LIMIT 10
        `).all();
        
        // Get total optimizations
        const totalOptimizations = db.prepare('SELECT COUNT(*) as count FROM optimizations').get();
        
        // Get users growth (simplified)
        const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
        
        res.render('pages/admin/dashboard', {
            stats: stats.reduce((acc, stat) => {
                acc[stat.metric_name] = stat.metric_value;
                return acc;
            }, {}),
            recentSearches,
            totalOptimizations: totalOptimizations.count,
            userCount: userCount.count
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).render('pages/error', { error: 'Failed to load dashboard' });
    }
});

// View all users
router.get('/users', isAuthenticated, (req, res) => {
    try {
        const db = getDatabase();
        const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
        res.render('pages/admin/users', { users });
    } catch (error) {
        console.error('Users error:', error);
        res.status(500).render('pages/error', { error: 'Failed to load users' });
    }
});

// View search history
router.get('/history', isAuthenticated, (req, res) => {
    try {
        const db = getDatabase();
        const history = db.prepare(`
            SELECT * FROM search_history 
            ORDER BY created_at DESC 
            LIMIT 50
        `).all();
        res.render('pages/admin/history', { history });
    } catch (error) {
        console.error('History error:', error);
        res.status(500).render('pages/error', { error: 'Failed to load history' });
    }
});

// View optimizations
router.get('/optimizations', isAuthenticated, (req, res) => {
    try {
        const db = getDatabase();
        const optimizations = db.prepare(`
            SELECT * FROM optimizations 
            ORDER BY created_at DESC 
            LIMIT 50
        `).all();
        res.render('pages/admin/optimizations', { optimizations });
    } catch (error) {
        console.error('Optimizations error:', error);
        res.status(500).render('pages/error', { error: 'Failed to load optimizations' });
    }
});

// API endpoint for stats
router.get('/api/stats', isAuthenticated, (req, res) => {
    try {
        const db = getDatabase();
        const stats = db.prepare('SELECT * FROM admin_stats').all();
        res.json({ success: true, stats });
    } catch (error) {
        console.error('Stats API error:', error);
        res.status(500).json({ error: 'Failed to retrieve stats' });
    }
});

module.exports = router;
