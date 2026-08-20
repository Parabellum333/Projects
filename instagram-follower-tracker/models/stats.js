const db = require('../models/database');

class StatsModel {
    // Get all daily stats ordered by date
    getAllStats() {
        const stmt = db.prepare('SELECT * FROM daily_stats ORDER BY date DESC');
        return stmt.all();
    }

    // Get stats for the last N days
    getStatsByDays(days = 30) {
        const stmt = db.prepare(`
            SELECT * FROM daily_stats 
            WHERE date >= date('now', ?)
            ORDER BY date ASC
        `);
        return stmt.all(`-${days} days`);
    }

    // Get today's stats
    getTodayStats() {
        const today = new Date().toISOString().split('T')[0];
        const stmt = db.prepare('SELECT * FROM daily_stats WHERE date = ?');
        return stmt.get(today);
    }

    // Get yesterday's stats
    getYesterdayStats() {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        const stmt = db.prepare('SELECT * FROM daily_stats WHERE date = ?');
        return stmt.get(yesterdayStr);
    }

    // Insert or update daily stats
    upsertDailyStats(date, followersCount, gained, lost) {
        const stmt = db.prepare(`
            INSERT INTO daily_stats (date, followers_count, followers_gained, followers_lost)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(date) DO UPDATE SET
                followers_count = excluded.followers_count,
                followers_gained = excluded.followers_gained,
                followers_lost = excluded.followers_lost
        `);
        return stmt.run(date, followersCount, gained, lost);
    }

    // Get total followers gained/lost
    getTotalChanges() {
        const stmt = db.prepare(`
            SELECT 
                SUM(followers_gained) as total_gained,
                SUM(followers_lost) as total_lost
            FROM daily_stats
        `);
        return stmt.get();
    }

    // Get average daily growth
    getAverageDailyGrowth(days = 30) {
        const stats = this.getStatsByDays(days);
        if (stats.length < 2) return 0;
        
        const totalGrowth = stats.reduce((sum, stat) => sum + stat.followers_gained - stat.followers_lost, 0);
        return totalGrowth / stats.length;
    }

    // Create notification
    createNotification(type, message) {
        const stmt = db.prepare('INSERT INTO notifications (type, message) VALUES (?, ?)');
        return stmt.run(type, message);
    }

    // Get unread notifications
    getUnreadNotifications() {
        const stmt = db.prepare('SELECT * FROM notifications WHERE is_read = 0 ORDER BY created_at DESC LIMIT 10');
        return stmt.all();
    }

    // Get all notifications
    getAllNotifications(limit = 20) {
        const stmt = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT ?');
        return stmt.all(limit);
    }

    // Mark notification as read
    markNotificationAsRead(id) {
        const stmt = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?');
        return stmt.run(id);
    }

    // Mark all notifications as read
    markAllNotificationsAsRead() {
        const stmt = db.prepare('UPDATE notifications SET is_read = 1');
        return stmt.run();
    }

    // Get app setting
    getSetting(key) {
        const stmt = db.prepare('SELECT value FROM app_settings WHERE key = ?');
        const result = stmt.get(key);
        return result ? result.value : null;
    }

    // Update app setting
    updateSetting(key, value) {
        const stmt = db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)');
        return stmt.run(key, value);
    }

    // Delete old stats (keep last N days)
    cleanupOldStats(daysToKeep = 365) {
        const stmt = db.prepare(`DELETE FROM daily_stats WHERE date < date('now', ?)`);
        return stmt.run(`-${daysToKeep} days`);
    }
}

module.exports = new StatsModel();
