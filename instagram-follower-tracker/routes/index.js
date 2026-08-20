const express = require('express');
const router = express.Router();
const statsModel = require('../models/stats');
const instagramService = require('../services/instagramService');
const scheduler = require('../services/scheduler');

// Main dashboard
router.get('/', async (req, res) => {
    try {
        const stats = statsModel.getStatsByDays(30);
        const totalChanges = statsModel.getTotalChanges();
        const prediction = instagramService.getPrediction(7);
        const notifications = statsModel.getUnreadNotifications();
        const lastSync = statsModel.getSetting('last_sync');
        
        // Get current followers (latest entry or 0)
        const currentFollowers = stats.length > 0 ? stats[stats.length - 1].followers_count : 0;
        const yesterdayStats = statsModel.getYesterdayStats();
        
        // Calculate daily change
        let dailyChange = 0;
        let dailyChangePercent = 0;
        if (yesterdayStats && stats.length > 0) {
            const todayStats = stats[stats.length - 1];
            dailyChange = todayStats.followers_count - yesterdayStats.followers_count;
            dailyChangePercent = ((dailyChange / yesterdayStats.followers_count) * 100).toFixed(2);
        }

        res.render('dashboard', {
            title: 'Dashboard',
            currentFollowers,
            dailyChange,
            dailyChangePercent,
            totalGained: totalChanges.total_gained || 0,
            totalLost: totalChanges.total_lost || 0,
            stats: JSON.stringify(stats),
            prediction,
            notifications,
            lastSync,
            chartData: stats.map(s => ({
                date: s.date,
                followers: s.followers_count,
                gained: s.followers_gained,
                lost: s.followers_lost
            }))
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.render('dashboard', {
            title: 'Dashboard',
            error: 'Eroare la încărcarea dashboard-ului',
            currentFollowers: 0,
            dailyChange: 0,
            dailyChangePercent: 0,
            totalGained: 0,
            totalLost: 0,
            stats: '[]',
            prediction: { message: 'Date insuficiente' },
            notifications: [],
            lastSync: null,
            chartData: []
        });
    }
});

// Analytics page with detailed charts
router.get('/analytics', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const stats = statsModel.getStatsByDays(days);
        
        res.render('analytics', {
            title: 'Analytics',
            stats: JSON.stringify(stats),
            selectedDays: days,
            chartData: stats.map(s => ({
                date: s.date,
                followers: s.followers_count,
                gained: s.followers_gained,
                lost: s.followers_lost,
                netChange: s.followers_gained - s.followers_lost
            }))
        });
    } catch (error) {
        res.render('analytics', {
            title: 'Analytics',
            error: 'Eroare la încărcarea analytics',
            stats: '[]',
            selectedDays: 30,
            chartData: []
        });
    }
});

// Notifications page
router.get('/notifications', (req, res) => {
    try {
        const notifications = statsModel.getAllNotifications(50);
        res.render('notifications', {
            title: 'Notificări',
            notifications
        });
    } catch (error) {
        res.render('notifications', {
            title: 'Notificări',
            error: 'Eroare la încărcarea notificărilor',
            notifications: []
        });
    }
});

// Mark notification as read
router.post('/notifications/:id/read', (req, res) => {
    try {
        statsModel.markNotificationAsRead(req.params.id);
        res.redirect('/notifications');
    } catch (error) {
        res.status(500).json({ error: 'Eroare la marcarea notificării' });
    }
});

// Mark all notifications as read
router.post('/notifications/read-all', (req, res) => {
    try {
        statsModel.markAllNotificationsAsRead();
        res.redirect('/notifications');
    } catch (error) {
        res.status(500).json({ error: 'Eroare la marcarea tuturor notificărilor' });
    }
});

// Settings page
router.get('/settings', (req, res) => {
    try {
        const threshold = statsModel.getSetting('follower_threshold');
        const notificationEnabled = statsModel.getSetting('notification_enabled') === 'true';
        const lastSync = statsModel.getSetting('last_sync');
        
        res.render('settings', {
            title: 'Setări',
            threshold,
            notificationEnabled,
            lastSync,
            success: req.query.success === 'true',
            error: req.query.error
        });
    } catch (error) {
        res.render('settings', {
            title: 'Setări',
            error: 'Eroare la încărcarea setărilor',
            threshold: 1000,
            notificationEnabled: true,
            lastSync: null
        });
    }
});

// Update settings
router.post('/settings', (req, res) => {
    try {
        const { threshold, notificationEnabled } = req.body;
        
        statsModel.updateSetting('follower_threshold', threshold || '1000');
        statsModel.updateSetting('notification_enabled', notificationEnabled ? 'true' : 'false');
        
        res.redirect('/settings?success=true');
    } catch (error) {
        res.redirect('/settings?error=Eroare la salvarea setărilor');
    }
});

// Manual sync endpoint
router.post('/sync', async (req, res) => {
    try {
        const result = await scheduler.runDailySync();
        if (result.success) {
            res.json({ 
                success: true, 
                message: 'Sincronizare completă cu succes',
                data: result
            });
        } else {
            res.status(500).json({ 
                success: false, 
                message: result.error || 'Eroare la sincronizare'
            });
        }
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message || 'Eroare la sincronizare'
        });
    }
});

// API endpoint for chart data
router.get('/api/chart-data', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const stats = statsModel.getStatsByDays(days);
        
        res.json({
            success: true,
            data: stats.map(s => ({
                date: s.date,
                followers: s.followers_count,
                gained: s.followers_gained,
                lost: s.followers_lost
            }))
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// API endpoint for predictions
router.get('/api/prediction', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const prediction = instagramService.getPrediction(days);
        res.json({ success: true, data: prediction });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
