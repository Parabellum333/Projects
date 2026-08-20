const FollowerStat = {
    db: null,

    setDatabase(database) {
        this.db = database;
    },

    record(userId, stats) {
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO follower_stats (user_id, follower_count, following_count, likes_count, video_count)
                VALUES (?, ?, ?, ?, ?)
            `;
            const params = [userId, stats.followerCount, stats.followingCount, stats.likesCount, stats.videoCount];
            this.db.run(sql, params, function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID });
            });
        });
    },

    getDailyStats(userId, days = 30) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT DATE(recorded_at) as date, 
                       MAX(follower_count) as follower_count,
                       MAX(following_count) as following_count,
                       MAX(likes_count) as likes_count,
                       MAX(video_count) as video_count
                FROM follower_stats
                WHERE user_id = ? AND recorded_at >= date('now', ?)
                GROUP BY DATE(recorded_at)
                ORDER BY date ASC
            `;
            this.db.all(sql, [userId, `-${days} days`], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },

    getWeeklyStats(userId, weeks = 12) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT strftime('%Y-%W', recorded_at) as week,
                       MIN(recorded_at) as week_start,
                       MAX(follower_count) as follower_count,
                       MAX(following_count) as following_count,
                       MAX(likes_count) as likes_count,
                       MAX(video_count) as video_count
                FROM follower_stats
                WHERE user_id = ? AND recorded_at >= date('now', ?)
                GROUP BY strftime('%Y-%W', recorded_at)
                ORDER BY week_start ASC
            `;
            this.db.all(sql, [userId, `-${weeks} weeks`], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },

    getLatest(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT * FROM follower_stats
                WHERE user_id = ?
                ORDER BY recorded_at DESC
                LIMIT 1
            `;
            this.db.get(sql, [userId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    }
};

module.exports = FollowerStat;
