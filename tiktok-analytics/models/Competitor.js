const Competitor = {
    db: null,

    setDatabase(database) {
        this.db = database;
    },

    add(userId, competitorUsername, competitorUserId) {
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO competitors (user_id, competitor_username, competitor_user_id)
                VALUES (?, ?, ?)
                ON CONFLICT(competitor_username) DO NOTHING
                RETURNING *
            `;
            this.db.get(sql, [userId, competitorUsername, competitorUserId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },

    getAll(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT * FROM competitors
                WHERE user_id = ?
                ORDER BY tracked_since DESC
            `;
            this.db.all(sql, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },

    remove(userId, competitorId) {
        return new Promise((resolve, reject) => {
            const sql = `
                DELETE FROM competitors
                WHERE id = ? AND user_id = ?
            `;
            this.db.run(sql, [competitorId, userId], function(err) {
                if (err) reject(err);
                else resolve({ changes: this.changes });
            });
        });
    }
};

module.exports = Competitor;
