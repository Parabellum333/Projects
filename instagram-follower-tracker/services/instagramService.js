const axios = require('axios');
const statsModel = require('../models/stats');

class InstagramService {
    constructor() {
        this.accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
        this.businessAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
        this.baseURL = 'https://graph.facebook.com/v18.0';
    }

    // Get current follower count from Instagram
    async getFollowerCount() {
        try {
            const response = await axios.get(`${this.baseURL}/${this.businessAccountId}`, {
                params: {
                    fields: 'followers_count',
                    access_token: this.accessToken
                }
            });

            return response.data.followers_count;
        } catch (error) {
            console.error('Error fetching Instagram followers:', error.response?.data || error.message);
            throw new Error('Failed to fetch follower count from Instagram');
        }
    }

    // Get account insights
    async getAccountInsights(period = 'day') {
        try {
            const response = await axios.get(`${this.baseURL}/${this.businessAccountId}/insights`, {
                params: {
                    metric: 'follower_count',
                    period: period,
                    access_token: this.accessToken
                }
            });

            return response.data.data;
        } catch (error) {
            console.error('Error fetching Instagram insights:', error.response?.data || error.message);
            throw new Error('Failed to fetch account insights');
        }
    }

    // Sync today's follower data
    async syncTodayData() {
        try {
            const currentFollowers = await this.getFollowerCount();
            const today = new Date().toISOString().split('T')[0];
            
            // Get yesterday's data to calculate changes
            const yesterdayStats = statsModel.getYesterdayStats();
            const todayStats = statsModel.getTodayStats();
            
            let gained = 0;
            let lost = 0;

            if (yesterdayStats) {
                const diff = currentFollowers - yesterdayStats.followers_count;
                if (diff > 0) {
                    gained = diff;
                } else if (diff < 0) {
                    lost = Math.abs(diff);
                }
            }

            // Upsert today's stats
            statsModel.upsertDailyStats(today, currentFollowers, gained, lost);

            // Update last sync time
            statsModel.updateSetting('last_sync', new Date().toISOString());

            // Check for threshold notifications
            await this.checkThresholdNotifications(currentFollowers);

            return {
                success: true,
                followers: currentFollowers,
                gained,
                lost,
                message: 'Data synchronized successfully'
            };
        } catch (error) {
            console.error('Error syncing Instagram data:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Check if follower count dropped below threshold
    async checkThresholdNotifications(currentFollowers) {
        const thresholdEnabled = statsModel.getSetting('notification_enabled');
        if (thresholdEnabled !== 'true') return;

        const threshold = parseInt(statsModel.getSetting('follower_threshold'));
        
        if (currentFollowers < threshold) {
            const message = `Alertă: Numărul de followeri a scăzut sub pragul de ${threshold}! Actualmente: ${currentFollowers}`;
            statsModel.createNotification('threshold_alert', message);
            
            // Here you could send email/SMS notifications
            await this.sendNotification(message);
        }
    }

    // Send notification (placeholder for email/SMS service)
    async sendNotification(message) {
        // Implement email/SMS sending logic here
        // For now, just log it
        console.log('NOTIFICATION:', message);
        
        // Example: Send email using nodemailer
        // const transporter = nodemailer.createTransport({...});
        // await transporter.sendMail({...});
    }

    // Get prediction based on trend
    getPrediction(days = 7) {
        const stats = statsModel.getStatsByDays(30);
        
        if (stats.length < 7) {
            return {
                predicted: null,
                message: 'Insufficient data for prediction'
            };
        }

        // Simple linear regression for prediction
        const n = stats.length;
        const sumX = stats.reduce((sum, _, i) => sum + i, 0);
        const sumY = stats.reduce((sum, stat) => sum + stat.followers_count, 0);
        const sumXY = stats.reduce((sum, stat, i) => sum + i * stat.followers_count, 0);
        const sumX2 = stats.reduce((sum, _, i) => sum + i * i, 0);

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;

        const lastDay = n - 1;
        const predictedValue = Math.round(slope * (lastDay + days) + intercept);
        const currentValue = stats[stats.length - 1].followers_count;
        const growth = predictedValue - currentValue;

        return {
            predicted: predictedValue,
            growth: growth,
            dailyAverage: slope.toFixed(2),
            message: `Predicție pentru peste ${days} zile`,
            trend: slope > 0 ? 'upward' : slope < 0 ? 'downward' : 'stable'
        };
    }

    // Validate connection
    async validateConnection() {
        try {
            const response = await axios.get(`${this.baseURL}/me`, {
                params: {
                    access_token: this.accessToken
                }
            });
            return { valid: true, account: response.data };
        } catch (error) {
            return { valid: false, error: error.response?.data?.message || error.message };
        }
    }
}

module.exports = new InstagramService();
