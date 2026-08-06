const Demographic = {
    db: null,

    setDatabase(database) {
        this.db = database;
    },

    saveAgeDistribution(userId, ageData) {
        return new Promise((resolve, reject) => {
            const statements = ageData.map(data => {
                return new Promise((res, rej) => {
                    const sql = `
                        INSERT INTO demographics (user_id, age_group, percentage, gender, country)
                        VALUES (?, ?, ?, 'all', 'all')
                        ON CONFLICT(user_id, age_group, gender, country) DO UPDATE SET
                            percentage = excluded.percentage,
                            recorded_at = CURRENT_TIMESTAMP
                    `;
                    this.db.run(sql, [userId, data.ageGroup, data.percentage], function(err) {
                        if (err) rej(err);
                        else res({ id: this.lastID });
                    });
                });
            });
            Promise.all(statements).then(resolve).catch(reject);
        });
    },

    saveGenderDistribution(userId, genderData) {
        return new Promise((resolve, reject) => {
            const statements = genderData.map(data => {
                return new Promise((res, rej) => {
                    const sql = `
                        INSERT INTO demographics (user_id, age_group, percentage, gender, country)
                        VALUES (?, 'all', ?, ?, 'all')
                        ON CONFLICT(user_id, age_group, gender, country) DO UPDATE SET
                            percentage = excluded.percentage,
                            recorded_at = CURRENT_TIMESTAMP
                    `;
                    this.db.run(sql, [userId, data.percentage, data.gender], function(err) {
                        if (err) rej(err);
                        else res({ id: this.lastID });
                    });
                });
            });
            Promise.all(statements).then(resolve).catch(reject);
        });
    },

    saveCountryDistribution(userId, countryData) {
        return new Promise((resolve, reject) => {
            const statements = countryData.map(data => {
                return new Promise((res, rej) => {
                    const sql = `
                        INSERT INTO demographics (user_id, age_group, percentage, gender, country)
                        VALUES (?, 'all', ?, 'all', ?)
                        ON CONFLICT(user_id, age_group, gender, country) DO UPDATE SET
                            percentage = excluded.percentage,
                            recorded_at = CURRENT_TIMESTAMP
                    `;
                    this.db.run(sql, [userId, data.percentage, data.country], function(err) {
                        if (err) rej(err);
                        else res({ id: this.lastID });
                    });
                });
            });
            Promise.all(statements).then(resolve).catch(reject);
        });
    },

    getAgeDistribution(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT age_group, percentage FROM demographics
                WHERE user_id = ? AND gender = 'all' AND country = 'all' AND age_group != 'all'
                ORDER BY percentage DESC
            `;
            this.db.all(sql, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },

    getGenderDistribution(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT gender, percentage FROM demographics
                WHERE user_id = ? AND age_group = 'all' AND country = 'all' AND gender != 'all'
                ORDER BY percentage DESC
            `;
            this.db.all(sql, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    },

    getCountryDistribution(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT country, percentage FROM demographics
                WHERE user_id = ? AND age_group = 'all' AND gender = 'all' AND country != 'all'
                ORDER BY percentage DESC
            `;
            this.db.all(sql, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }
};

module.exports = Demographic;
