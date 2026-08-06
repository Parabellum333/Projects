const express = require('express');
const router = express.Router();
const db = require('../models/database');
const FollowerStat = require('../models/FollowerStat');
const Video = require('../models/Video');
const Demographic = require('../models/Demographic');

// Set database for models
FollowerStat.setDatabase(db.getDb());
Video.setDatabase(db.getDb());
Demographic.setDatabase(db.getDb());

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
};

// Get follower stats
router.get('/stats/followers', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const period = req.query.period || 'daily';
        const days = parseInt(req.query.days) || 30;
        
        let stats;
        if (period === 'weekly') {
            stats = await FollowerStat.getWeeklyStats(userId, Math.ceil(days / 7));
        } else {
            stats = await FollowerStat.getDailyStats(userId, days);
        }
        
        res.json({ success: true, data: stats });
    } catch (error) {
        console.error('API stats error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get top videos
router.get('/videos/top', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const limit = parseInt(req.query.limit) || 10;
        
        const videos = await Video.getTopVideos(userId, limit);
        
        res.json({ success: true, data: videos });
    } catch (error) {
        console.error('API videos error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get demographics
router.get('/demographics', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        
        const [age, gender, countries] = await Promise.all([
            Demographic.getAgeDistribution(userId),
            Demographic.getGenderDistribution(userId),
            Demographic.getCountryDistribution(userId)
        ]);
        
        res.json({
            success: true,
            data: {
                age,
                gender,
                countries
            }
        });
    } catch (error) {
        console.error('API demographics error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get engagement metrics
router.get('/engagement', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const latestStats = await FollowerStat.getLatest(userId);
        const topVideos = await Video.getTopVideos(userId, 10);
        
        let engagementRate = 0;
        let avgViews = 0;
        let avgLikes = 0;
        let avgComments = 0;
        let avgShares = 0;
        
        if (latestStats && latestStats.follower_count > 0) {
            const totalLikesPerVideo = latestStats.likes_count / Math.max(latestStats.video_count, 1);
            engagementRate = ((totalLikesPerVideo / latestStats.follower_count) * 100).toFixed(2);
        }
        
        if (topVideos.length > 0) {
            avgViews = Math.round(topVideos.reduce((sum, v) => sum + (v.view_count || v.statistics?.play_count || 0), 0) / topVideos.length);
            avgLikes = Math.round(topVideos.reduce((sum, v) => sum + (v.like_count || v.statistics?.like_count || 0), 0) / topVideos.length);
            avgComments = Math.round(topVideos.reduce((sum, v) => sum + (v.comment_count || v.statistics?.comment_count || 0), 0) / topVideos.length);
            avgShares = Math.round(topVideos.reduce((sum, v) => sum + (v.share_count || v.statistics?.share_count || 0), 0) / topVideos.length);
        }
        
        res.json({
            success: true,
            data: {
                engagementRate,
                avgViews,
                avgLikes,
                avgComments,
                avgShares,
                totalVideos: latestStats?.video_count || 0,
                totalFollowers: latestStats?.follower_count || 0
            }
        });
    } catch (error) {
        console.error('API engagement error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
