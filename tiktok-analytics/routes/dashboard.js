const express = require('express');
const router = express.Router();
const db = require('../models/database');
const User = require('../models/User');
const FollowerStat = require('../models/FollowerStat');
const Video = require('../models/Video');
const Demographic = require('../models/Demographic');
const Competitor = require('../models/Competitor');
const TikTokAPI = require('../utils/tiktokApi');
const PDFGenerator = require('../utils/pdfGenerator');

// Initialize TikTok API
const tiktokAPI = new TikTokAPI(
    process.env.TIKTOK_CLIENT_KEY || 'demo_key',
    process.env.TIKTOK_CLIENT_SECRET || 'demo_secret'
);

// Set database for models
User.setDatabase(db.getDb());
FollowerStat.setDatabase(db.getDb());
Video.setDatabase(db.getDb());
Demographic.setDatabase(db.getDb());
Competitor.setDatabase(db.getDb());

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/tiktok');
    }
    next();
};

// Dashboard
router.get('/dashboard', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        
        // Get latest stats
        const latestStats = await FollowerStat.getLatest(userId);
        
        // Get daily stats for chart
        const dailyStats = await FollowerStat.getDailyStats(userId, 30);
        
        // Get top videos
        const topVideos = await Video.getTopVideos(userId, 10);
        
        // Get demographics
        const ageDistribution = await Demographic.getAgeDistribution(userId);
        const genderDistribution = await Demographic.getGenderDistribution(userId);
        const countryDistribution = await Demographic.getCountryDistribution(userId);
        
        // Get competitors
        const competitors = await Competitor.getAll(userId);
        
        // Calculate engagement rate
        let engagementRate = 0;
        if (latestStats && latestStats.follower_count > 0) {
            const avgLikes = latestStats.likes_count / Math.max(latestStats.video_count, 1);
            engagementRate = ((avgLikes / latestStats.follower_count) * 100).toFixed(2);
        }
        
        res.render('dashboard', {
            user: req.session.user,
            stats: latestStats,
            dailyStats,
            topVideos,
            ageDistribution,
            genderDistribution,
            countryDistribution,
            competitors,
            engagementRate
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.render('dashboard', {
            user: req.session.user,
            stats: null,
            dailyStats: [],
            topVideos: [],
            ageDistribution: [],
            genderDistribution: [],
            countryDistribution: [],
            competitors: [],
            engagementRate: 0,
            error: 'Failed to load dashboard data'
        });
    }
});

// Refresh data from TikTok
router.post('/dashboard/refresh', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const accessToken = req.session.user.accessToken;
        const tiktokUserId = req.session.user.tiktokUserId;
        
        // Check if token needs refresh
        if (Date.now() >= req.session.user.tokenExpiresAt) {
            const newTokens = await tiktokAPI.refreshAccessToken(req.session.user.refreshToken);
            req.session.user.accessToken = newTokens.accessToken;
            req.session.user.refreshToken = newTokens.refreshToken;
            req.session.user.tokenExpiresAt = newTokens.tokenExpiresAt;
            
            // Update in database
            await User.updateTokens(
                userId,
                newTokens.accessToken,
                newTokens.refreshToken,
                newTokens.tokenExpiresAt
            );
        }
        
        // Get user stats from TikTok
        const userStats = await tiktokAPI.getUserStats(accessToken, tiktokUserId);
        
        // Record stats
        await FollowerStat.record(userId, {
            followerCount: userStats.follower_count,
            followingCount: userStats.following_count,
            likesCount: userStats.likes_count,
            videoCount: userStats.video_count
        });
        
        // Get and store videos
        const videosData = await tiktokAPI.getUserVideos(accessToken, tiktokUserId, 30);
        if (videosData.videos) {
            for (const video of videosData.videos) {
                await Video.create({
                    userId,
                    videoId: video.id,
                    description: video.desc,
                    viewCount: video.statistics?.play_count || 0,
                    likeCount: video.statistics?.like_count || 0,
                    commentCount: video.statistics?.comment_count || 0,
                    shareCount: video.statistics?.share_count || 0,
                    playCount: video.statistics?.play_count || 0
                });
            }
        }
        
        // Store mock demographics (TikTok API has limited demographic access)
        const demographics = tiktokAPI.getMockDemographics();
        await Demographic.saveAgeDistribution(userId, demographics.age);
        await Demographic.saveGenderDistribution(userId, demographics.gender);
        await Demographic.saveCountryDistribution(userId, demographics.countries);
        
        res.json({ success: true, message: 'Data refreshed successfully' });
    } catch (error) {
        console.error('Refresh error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Export PDF report
router.get('/dashboard/export-pdf', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        
        // Get all necessary data
        const [latestStats, topVideos] = await Promise.all([
            FollowerStat.getLatest(userId),
            Video.getTopVideos(userId, 10)
        ]);
        
        const [ageDistribution, genderDistribution, countryDistribution] = await Promise.all([
            Demographic.getAgeDistribution(userId),
            Demographic.getGenderDistribution(userId),
            Demographic.getCountryDistribution(userId)
        ]);
        
        const demographics = {
            age: ageDistribution,
            gender: genderDistribution,
            countries: countryDistribution
        };
        
        const userData = {
            display_name: req.session.user.displayName,
            username: req.session.user.username,
            avatar_url: req.session.user.avatarUrl
        };
        
        // Generate PDF
        const pdfBuffer = await PDFGenerator.generateDashboardReport(
            userData,
            latestStats,
            topVideos,
            demographics
        );
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=tiktok-analytics-${Date.now()}.pdf`);
        res.send(pdfBuffer);
    } catch (error) {
        console.error('PDF export error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Competitors page
router.get('/competitors', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const competitors = await Competitor.getAll(userId);
        
        res.render('competitors', {
            user: req.session.user,
            competitors
        });
    } catch (error) {
        console.error('Competitors error:', error);
        res.render('competitors', {
            user: req.session.user,
            competitors: [],
            error: 'Failed to load competitors'
        });
    }
});

// Add competitor
router.post('/competitors/add', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { username } = req.body;
        
        if (!username) {
            return res.status(400).json({ success: false, message: 'Username is required' });
        }
        
        // In a real implementation, you would fetch the competitor's TikTok user ID
        // For demo purposes, we'll generate a mock ID
        const competitorUserId = `competitor_${Date.now()}`;
        
        await Competitor.add(userId, username, competitorUserId);
        
        res.json({ success: true, message: 'Competitor added successfully' });
    } catch (error) {
        console.error('Add competitor error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Remove competitor
router.delete('/competitors/:id', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const competitorId = parseInt(req.params.id);
        
        await Competitor.remove(userId, competitorId);
        
        res.json({ success: true, message: 'Competitor removed successfully' });
    } catch (error) {
        console.error('Remove competitor error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Compare with competitors
router.get('/competitors/compare', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        
        // Get user stats
        const userStats = await FollowerStat.getLatest(userId);
        
        // Get competitors
        const competitors = await Competitor.getAll(userId);
        
        // In a real implementation, you would fetch competitor stats from TikTok API
        // For demo, we'll generate mock stats
        const competitorStats = competitors.map(comp => ({
            username: comp.competitor_username,
            stats: {
                follower_count: Math.floor(Math.random() * 100000) + 10000,
                following_count: Math.floor(Math.random() * 500) + 100,
                likes_count: Math.floor(Math.random() * 1000000) + 100000,
                video_count: Math.floor(Math.random() * 200) + 20
            }
        }));
        
        res.render('comparison', {
            user: req.session.user,
            userStats,
            competitorStats
        });
    } catch (error) {
        console.error('Comparison error:', error);
        res.render('comparison', {
            user: req.session.user,
            userStats: null,
            competitorStats: [],
            error: 'Failed to load comparison data'
        });
    }
});

// Export comparison PDF
router.get('/competitors/export-pdf', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const userStats = await FollowerStat.getLatest(userId);
        const competitors = await Competitor.getAll(userId);
        
        const competitorStats = competitors.map(comp => ({
            username: comp.competitor_username,
            stats: {
                follower_count: Math.floor(Math.random() * 100000) + 10000,
                following_count: Math.floor(Math.random() * 500) + 100,
                likes_count: Math.floor(Math.random() * 1000000) + 100000,
                video_count: Math.floor(Math.random() * 200) + 20
            }
        }));
        
        const pdfBuffer = await PDFGenerator.generateComparisonReport(userStats, competitorStats);
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=competitor-comparison-${Date.now()}.pdf`);
        res.send(pdfBuffer);
    } catch (error) {
        console.error('PDF export error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
