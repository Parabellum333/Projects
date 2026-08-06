const User = {
    db: null,

    setDatabase(database) {
        this.db = database;
    },

    create(userData) {
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO users (tiktok_user_id, username, display_name, avatar_url, access_token, refresh_token, token_expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(tiktok_user_id) DO UPDATE SET
                    username = excluded.username,
                    display_name = excluded.display_name,
                    avatar_url = excluded.avatar_url,
                    access_token = excluded.access_token,
                    refresh_token = excluded.refresh_token,
                    token_expires_at = excluded.token_expires_at,
                    updated_at = CURRENT_TIMESTAMP
                RETURNING *
            `;
            const params = [
                userData.tiktokUserId,
                userData.username,
                userData.displayName,
                userData.avatarUrl,
                userData.accessToken,
                userData.refreshToken,
                userData.tokenExpiresAt
            ];
            this.db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },

    findById(id) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM users WHERE id = ?';
            this.db.get(sql, [id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },

    findByTikTokUserId(tiktokUserId) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM users WHERE tiktok_user_id = ?';
            this.db.get(sql, [tiktokUserId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },

    updateTokens(userId, accessToken, refreshToken, expiresAt) {
        return new Promise((resolve, reject) => {
            const sql = `
                UPDATE users 
                SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `;
            this.db.run(sql, [accessToken, refreshToken, expiresAt, userId], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
    }
};

module.exports = User;
