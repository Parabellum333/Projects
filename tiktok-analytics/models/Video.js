const Video = {
    db: null,

    setDatabase(database) {
        this.db = database;
    },

    create(videoData) {
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO videos (user_id, video_id, description, view_count, like_count, comment_count, share_count, play_count)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(video_id) DO UPDATE SET
                    view_count = excluded.view_count,
                    like_count = excluded.like_count,
                    comment_count = excluded.comment_count,
                    share_count = excluded.share_count,
                    play_count = excluded.play_count
                RETURNING *
            `;
            const params = [
                videoData.userId,
                videoData.videoId,
                videoData.description,
                videoData.viewCount,
                videoData.likeCount,
                videoData.commentCount,
                videoData.shareCount,
                videoData.playCount
            ];
            this.db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },

    getTopVideos(userId, limit = 10) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT * FROM videos
                WHERE user_id = ?
                ORDER BY view_count DESC
                LIMIT ?
            `;
            this.db.all(sql, [userId, limit], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },

    getAll(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT * FROM videos
                WHERE user_id = ?
                ORDER BY created_at DESC
            `;
            this.db.all(sql, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }
};

module.exports = Video;
